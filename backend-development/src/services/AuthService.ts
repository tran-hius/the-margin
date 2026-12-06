import { appConfig } from '../config/app.config.js';
import {
  IAdminPublicProfile,
  IAuthTokensResult,
  ILoginDto,
  IUpdateCredentialsDto,
} from '../interfaces/auth.interface.js';
import { RedisClient } from '../redis/RedisClient.js';
import { IAdminRepository } from '../repositories/interfaces/IAdminRepository.js';
import { AppError } from '../utils/AppError.js';
import { JwtUtil } from '../utils/JwtUtil.js';
import { logger } from '../utils/Logger.js';
import { PasswordHasher } from '../utils/PasswordHasher.js';
import { SecurityService } from './SecurityService.js';

interface RefreshFamilySession {
  adminId: number;
  currentJti: string;
  tokenHash: string;
}

export class AuthService {
  private readonly adminRepository: IAdminRepository;
  private readonly redisClient: RedisClient;
  private readonly passwordHasher: PasswordHasher;
  private readonly jwtUtil: JwtUtil;
  private readonly securityService: SecurityService;

  constructor(
    adminRepository: IAdminRepository,
    redisClient: RedisClient = RedisClient.getInstance(),
    passwordHasher: PasswordHasher = new PasswordHasher(),
    jwtUtil: JwtUtil = new JwtUtil(),
    securityService?: SecurityService,
  ) {
    this.adminRepository = adminRepository;
    this.redisClient = redisClient;
    this.passwordHasher = passwordHasher;
    this.jwtUtil = jwtUtil;
    this.securityService = securityService ?? new SecurityService(redisClient);
  }

  private getFamilyKey(familyId: string): string {
    return `auth:rt:family:${familyId}`;
  }

  private getUsedJtiKey(jti: string): string {
    return `auth:rt:used:${jti}`;
  }

  public async login(dto: ILoginDto): Promise<IAuthTokensResult> {
    const admin = await this.adminRepository.findByEmail(dto.email);
    if (!admin) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const isPasswordValid = await this.passwordHasher.verifyPassword(
      admin.passwordHash,
      dto.password,
    );
    if (!isPasswordValid) {
      throw AppError.unauthorized('Invalid email or password');
    }

    const twoFaEnabled = await this.securityService.is2faEnabled(admin.id);
    if (twoFaEnabled) {
      if (!dto.totpCode) {
        throw AppError.unauthorized('Two-factor authentication code required');
      }
      const valid2fa = await this.securityService.verify2fa(
        admin.id,
        dto.totpCode,
      );
      if (!valid2fa) {
        throw AppError.unauthorized('Invalid two-factor authentication code');
      }
    }

    const accessToken = this.jwtUtil.signAccessToken({
      sub: admin.id,
      email: admin.email,
      role: 'ADMIN',
    });

    const {
      token: refreshToken,
      jti,
      familyId,
    } = this.jwtUtil.signRefreshToken({
      sub: admin.id,
      email: admin.email,
      role: 'ADMIN',
    });

    const tokenHash = this.passwordHasher.hashToken(refreshToken);
    const session: RefreshFamilySession = {
      adminId: admin.id,
      currentJti: jti,
      tokenHash,
    };

    await this.redisClient
      .getClient()
      .set(
        this.getFamilyKey(familyId),
        JSON.stringify(session),
        'EX',
        appConfig.jwt.refreshTtlSeconds,
      );

    await this.securityService.registerSession(admin.id, familyId, {
      ip: dto.sessionMeta?.ip ?? null,
      userAgent: dto.sessionMeta?.userAgent ?? null,
    });

    const csrfToken = this.passwordHasher.generateCsrfToken();

    return {
      accessToken,
      refreshToken,
      csrfToken,
      admin: admin.toPublicProfile(),
    };
  }

  public async refreshTokens(refreshToken: string): Promise<IAuthTokensResult> {
    if (!refreshToken) {
      throw AppError.unauthorized('Refresh token is required');
    }

    const decoded = this.jwtUtil.verifyRefreshToken(refreshToken);
    const redis = this.redisClient.getClient();

    // Reuse detection: check if this JTI was already rotated
    const usedFamily = await redis.get(this.getUsedJtiKey(decoded.jti));
    if (usedFamily) {
      logger.warn(
        { adminId: decoded.sub, familyId: decoded.familyId, jti: decoded.jti },
        'Refresh token reuse detected! Revoking token family.',
      );
      await redis.del(this.getFamilyKey(decoded.familyId));
      throw AppError.unauthorized(
        'Refresh token reuse detected. Session revoked.',
      );
    }

    const familyRaw = await redis.get(this.getFamilyKey(decoded.familyId));
    if (!familyRaw) {
      throw AppError.unauthorized('Refresh session expired or revoked');
    }

    const session = JSON.parse(familyRaw) as RefreshFamilySession;
    const incomingHash = this.passwordHasher.hashToken(refreshToken);

    if (
      session.currentJti !== decoded.jti ||
      session.tokenHash !== incomingHash
    ) {
      await redis.del(this.getFamilyKey(decoded.familyId));
      throw AppError.unauthorized('Invalid refresh token state');
    }

    const admin = await this.adminRepository.findById(decoded.sub);
    if (!admin) {
      await redis.del(this.getFamilyKey(decoded.familyId));
      throw AppError.unauthorized('Admin account not found');
    }

    // Mark current JTI as used for reuse detection
    await redis.set(
      this.getUsedJtiKey(decoded.jti),
      decoded.familyId,
      'EX',
      appConfig.jwt.refreshTtlSeconds,
    );

    const newAccessToken = this.jwtUtil.signAccessToken({
      sub: admin.id,
      email: admin.email,
      role: 'ADMIN',
    });

    const { token: newRefreshToken, jti: newJti } =
      this.jwtUtil.signRefreshToken({
        sub: admin.id,
        email: admin.email,
        role: 'ADMIN',
        familyId: decoded.familyId,
      });

    const newSession: RefreshFamilySession = {
      adminId: admin.id,
      currentJti: newJti,
      tokenHash: this.passwordHasher.hashToken(newRefreshToken),
    };

    await redis.set(
      this.getFamilyKey(decoded.familyId),
      JSON.stringify(newSession),
      'EX',
      appConfig.jwt.refreshTtlSeconds,
    );

    const csrfToken = this.passwordHasher.generateCsrfToken();

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      csrfToken,
      admin: admin.toPublicProfile(),
    };
  }

  public async logout(refreshToken?: string): Promise<void> {
    if (!refreshToken) {
      return;
    }

    try {
      const decoded = this.jwtUtil.verifyRefreshToken(refreshToken);
      await this.redisClient
        .getClient()
        .del(this.getFamilyKey(decoded.familyId));
    } catch {
      // Ignore invalid or expired token on logout
    }
  }

  public async getProfile(adminId: number): Promise<IAdminPublicProfile> {
    const admin = await this.adminRepository.findById(adminId);
    if (!admin) {
      throw AppError.notFound('Admin account not found');
    }
    return admin.toPublicProfile();
  }

  public async updateCredentials(
    adminId: number,
    dto: IUpdateCredentialsDto,
  ): Promise<IAdminPublicProfile> {
    const admin = await this.adminRepository.findById(adminId);
    if (!admin) {
      throw AppError.notFound('Admin account not found');
    }

    const isPasswordValid = await this.passwordHasher.verifyPassword(
      admin.passwordHash,
      dto.currentPassword,
    );
    if (!isPasswordValid) {
      throw AppError.unauthorized('Current password is incorrect');
    }

    const nextEmail = dto.email ? dto.email.toLowerCase().trim() : admin.email;
    if (nextEmail !== admin.email) {
      const existingByEmail = await this.adminRepository.findByEmail(nextEmail);
      if (existingByEmail && existingByEmail.id !== admin.id) {
        throw AppError.conflict('Email address is already in use');
      }
    }

    const nextPasswordHash = dto.newPassword
      ? await this.passwordHasher.hashPassword(dto.newPassword)
      : admin.passwordHash;

    const updated = await this.adminRepository.updateCredentials(adminId, {
      email: nextEmail,
      passwordHash: nextPasswordHash,
    });

    if (!updated) {
      throw new AppError('Failed to update admin credentials', 500);
    }

    return updated.toPublicProfile();
  }
}
