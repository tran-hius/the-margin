import { NextFunction, Request, Response } from 'express';
import { appConfig } from '../config/app.config.js';
import { Role } from '../types/auth.types.js';
import { AppError } from '../utils/AppError.js';
import { JwtUtil } from '../utils/JwtUtil.js';

const jwtUtil = new JwtUtil();

export const authenticate = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    next(
      AppError.unauthorized(
        'Missing or invalid Authorization Bearer token header',
      ),
    );
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    next(AppError.unauthorized('Access token is empty'));
    return;
  }

  try {
    const decoded = jwtUtil.verifyAccessToken(token);
    req.admin = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    };
    next();
  } catch (error) {
    next(error);
  }
};

export const authorize = (...allowedRoles: Role[]) => {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.admin) {
      next(AppError.unauthorized('Authentication required'));
      return;
    }

    if (!allowedRoles.includes(req.admin.role)) {
      next(
        AppError.forbidden(
          'You do not have permission to perform this operation',
        ),
      );
      return;
    }

    next();
  };
};

/**
 * Double-Submit Cookie CSRF protection middleware for endpoints that rely on
 * the HttpOnly refresh token cookie (e.g., /auth/refresh and /auth/logout).
 * If the client sends the refresh token via HttpOnly cookie, it must also
 * supply the matching X-CSRF-Token header.
 */
export const verifyCsrfForCookieAuth = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  const cookieRefreshToken = req.cookies?.[
    appConfig.cookies.refreshTokenName
  ] as string | undefined;

  // If refresh token is not being sent via cookie (e.g. API client passing it in body), skip CSRF cookie check
  if (!cookieRefreshToken) {
    next();
    return;
  }

  const csrfCookie = req.cookies?.[appConfig.cookies.csrfTokenName] as
    string | undefined;
  const csrfHeader = req.headers[appConfig.cookies.csrfHeaderName] as
    string | undefined;

  if (!csrfCookie || !csrfHeader || csrfCookie !== csrfHeader) {
    next(AppError.forbidden('Invalid or missing CSRF token'));
    return;
  }

  next();
};
