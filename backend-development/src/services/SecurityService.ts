import { appConfig } from '../config/app.config.js';
import { RedisClient } from '../redis/RedisClient.js';
import { AppError } from '../utils/AppError.js';
import { TotpUtil } from '../utils/TotpUtil.js';

export interface ActiveSessionInfo {
  familyId: string;
  ip: string | null;
  userAgent: string | null;
  createdAt: string;
  lastActiveAt: string;
}

interface StoredTwoFactorConfig {
  enabled: boolean;
  secret: string;
  backupCodeHashes: string[];
  enabledAt: string | null;
}

export class SecurityService {
  private readonly redisClient: RedisClient;

  constructor(redisClient: RedisClient = RedisClient.getInstance()) {
    this.redisClient = redisClient;
  }

  private get2faKey(adminId: number): string {
    return `auth:2fa:admin:${adminId}`;
  }

  private getSessionsSetKey(adminId: number): string {
    return `auth:sessions:admin:${adminId}`;
  }

  private getSessionMetaKey(familyId: string): string {
    return `auth:session:meta:${familyId}`;
  }

  private getRefreshFamilyKey(familyId: string): string {
    return `auth:rt:family:${familyId}`;
  }

  public async get2faStatus(adminId: number): Promise<{
    enabled: boolean;
    enabledAt: string | null;
    remainingBackupCodes: number;
  }> {
    const raw = await this.redisClient.getClient().get(this.get2faKey(adminId));
    if (!raw) {
      return { enabled: false, enabledAt: null, remainingBackupCodes: 0 };
    }
    const parsed = JSON.parse(raw) as StoredTwoFactorConfig;
    return {
      enabled: parsed.enabled,
      enabledAt: parsed.enabledAt,
      remainingBackupCodes: parsed.backupCodeHashes.length,
    };
  }

  public async is2faEnabled(adminId: number): Promise<boolean> {
    const status = await this.get2faStatus(adminId);
    return status.enabled;
  }

  public async begin2faSetup(
    adminId: number,
    email: string,
  ): Promise<{ secret: string; otpauthUrl: string; backupCodes: string[] }> {
    const secret = TotpUtil.generateSecret();
    const backupCodes = TotpUtil.generateBackupCodes(8);
    const pending: StoredTwoFactorConfig = {
      enabled: false,
      secret,
      backupCodeHashes: backupCodes.map((c) => TotpUtil.hashBackupCode(c)),
      enabledAt: null,
    };
    await this.redisClient
      .getClient()
      .set(this.get2faKey(adminId), JSON.stringify(pending));

    return {
      secret,
      otpauthUrl: TotpUtil.buildOtpAuthUri(secret, email),
      backupCodes,
    };
  }

  public async enable2fa(adminId: number, code: string): Promise<void> {
    const raw = await this.redisClient.getClient().get(this.get2faKey(adminId));
    if (!raw) {
      throw AppError.badRequest('2FA setup has not been initiated');
    }
    const config = JSON.parse(raw) as StoredTwoFactorConfig;
    if (!TotpUtil.verifyCode(config.secret, code)) {
      throw AppError.badRequest('Invalid 6-digit verification code');
    }
    config.enabled = true;
    config.enabledAt = new Date().toISOString();
    await this.redisClient
      .getClient()
      .set(this.get2faKey(adminId), JSON.stringify(config));
  }

  public async verify2fa(adminId: number, code: string): Promise<boolean> {
    const raw = await this.redisClient.getClient().get(this.get2faKey(adminId));
    if (!raw) return true;
    const config = JSON.parse(raw) as StoredTwoFactorConfig;
    if (!config.enabled) return true;

    if (TotpUtil.verifyCode(config.secret, code)) {
      return true;
    }

    const hash = TotpUtil.hashBackupCode(code);
    const idx = config.backupCodeHashes.indexOf(hash);
    if (idx !== -1) {
      config.backupCodeHashes.splice(idx, 1);
      await this.redisClient
        .getClient()
        .set(this.get2faKey(adminId), JSON.stringify(config));
      return true;
    }

    return false;
  }

  public async disable2fa(adminId: number, code: string): Promise<void> {
    const valid = await this.verify2fa(adminId, code);
    if (!valid) {
      throw AppError.badRequest('Invalid 2FA or backup code');
    }
    await this.redisClient.getClient().del(this.get2faKey(adminId));
  }

  public async registerSession(
    adminId: number,
    familyId: string,
    meta: { ip: string | null; userAgent: string | null },
  ): Promise<void> {
    const redis = this.redisClient.getClient();
    const now = new Date().toISOString();
    const record: ActiveSessionInfo = {
      familyId,
      ip: meta.ip,
      userAgent: meta.userAgent,
      createdAt: now,
      lastActiveAt: now,
    };
    await redis.set(
      this.getSessionMetaKey(familyId),
      JSON.stringify(record),
      'EX',
      appConfig.jwt.refreshTtlSeconds,
    );
    await redis.sadd(this.getSessionsSetKey(adminId), familyId);
  }

  public async listSessions(adminId: number): Promise<ActiveSessionInfo[]> {
    const redis = this.redisClient.getClient();
    const familyIds = await redis.smembers(this.getSessionsSetKey(adminId));
    const active: ActiveSessionInfo[] = [];

    for (const familyId of familyIds) {
      const [metaRaw, familyExists] = await Promise.all([
        redis.get(this.getSessionMetaKey(familyId)),
        redis.exists(this.getRefreshFamilyKey(familyId)),
      ]);
      if (!familyExists || !metaRaw) {
        await redis.srem(this.getSessionsSetKey(adminId), familyId);
        continue;
      }
      active.push(JSON.parse(metaRaw) as ActiveSessionInfo);
    }

    return active.sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));
  }

  public async revokeSession(adminId: number, familyId: string): Promise<void> {
    const redis = this.redisClient.getClient();
    await Promise.all([
      redis.del(this.getRefreshFamilyKey(familyId)),
      redis.del(this.getSessionMetaKey(familyId)),
      redis.srem(this.getSessionsSetKey(adminId), familyId),
    ]);
  }

  public async revokeAllSessions(adminId: number): Promise<number> {
    const redis = this.redisClient.getClient();
    const familyIds = await redis.smembers(this.getSessionsSetKey(adminId));
    for (const familyId of familyIds) {
      await Promise.all([
        redis.del(this.getRefreshFamilyKey(familyId)),
        redis.del(this.getSessionMetaKey(familyId)),
      ]);
    }
    await redis.del(this.getSessionsSetKey(adminId));
    return familyIds.length;
  }
}
