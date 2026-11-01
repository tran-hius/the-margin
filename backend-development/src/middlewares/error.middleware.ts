import { NextFunction, Request, Response } from 'express';
import { ApiErrorPayload } from '../types/api.types.js';
import { AppError } from '../utils/AppError.js';
import { logger } from '../utils/Logger.js';

export const errorMiddleware = (
  err: Error,
  req: Request,
  res: Response,
  _next: NextFunction,
): void => {
  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error(
        { err, path: req.originalUrl, method: req.method },
        err.message,
      );
    } else {
      logger.warn(
        { code: err.code, path: req.originalUrl, method: req.method },
        err.message,
      );
    }

    const payload: ApiErrorPayload = {
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    };

    res.status(err.statusCode).json(payload);
    return;
  }

  // Log unexpected internal errors without leaking sensitive details to the client
  logger.error(
    { err, path: req.originalUrl, method: req.method },
    'Unhandled internal server error',
  );

  const payload: ApiErrorPayload = {
    success: false,
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected internal server error occurred',
  };

  res.status(500).json(payload);
};
