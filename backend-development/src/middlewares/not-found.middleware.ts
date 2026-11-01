import { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/AppError.js';

export const notFoundMiddleware = (
  req: Request,
  _res: Response,
  next: NextFunction,
): void => {
  next(
    AppError.notFound(`Route ${req.method} ${req.originalUrl} was not found`),
  );
};
