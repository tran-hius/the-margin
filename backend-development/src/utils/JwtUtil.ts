import jwt, { SignOptions } from 'jsonwebtoken';
import crypto from 'node:crypto';
import { appConfig } from '../config/app.config.js';
import { env } from '../config/env.js';
import {
  AccessTokenPayload,
  RefreshTokenPayload,
  Role,
} from '../types/auth.types.js';
import { AppError } from './AppError.js';

export class JwtUtil {
  public signAccessToken(payload: {
    sub: number;
    email: string;
    role: Role;
  }): string {
    const tokenPayload: AccessTokenPayload = {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      type: 'access',
    };

    const options: SignOptions = {
      expiresIn: appConfig.jwt.accessExpiresIn as SignOptions['expiresIn'],
    };

    return jwt.sign(tokenPayload, env.jwt.accessSecret, options);
  }

  public signRefreshToken(payload: {
    sub: number;
    email: string;
    role: Role;
    familyId?: string;
  }): { token: string; jti: string; familyId: string } {
    const jti = crypto.randomUUID();
    const familyId = payload.familyId ?? crypto.randomUUID();

    const tokenPayload: RefreshTokenPayload = {
      sub: payload.sub,
      email: payload.email,
      role: payload.role,
      jti,
      familyId,
      type: 'refresh',
    };

    const options: SignOptions = {
      expiresIn: appConfig.jwt.refreshExpiresIn as SignOptions['expiresIn'],
    };

    const token = jwt.sign(tokenPayload, env.jwt.refreshSecret, options);
    return { token, jti, familyId };
  }

  public verifyAccessToken(token: string): AccessTokenPayload {
    try {
      const decoded = jwt.verify(
        token,
        env.jwt.accessSecret,
      ) as unknown as AccessTokenPayload;
      if (decoded.type !== 'access') {
        throw AppError.unauthorized('Invalid access token type');
      }
      return decoded;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw AppError.unauthorized('Invalid or expired access token');
    }
  }

  public verifyRefreshToken(token: string): RefreshTokenPayload {
    try {
      const decoded = jwt.verify(
        token,
        env.jwt.refreshSecret,
      ) as unknown as RefreshTokenPayload;
      if (decoded.type !== 'refresh' || !decoded.jti || !decoded.familyId) {
        throw AppError.unauthorized('Invalid refresh token payload');
      }
      return decoded;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw AppError.unauthorized('Invalid or expired refresh token');
    }
  }
}
