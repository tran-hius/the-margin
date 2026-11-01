import { Response } from 'express';
import { ApiSuccessPayload } from '../types/api.types.js';

export class ApiResponse {
  public static success<T>(
    res: Response,
    data: T,
    message = 'Success',
    statusCode = 200,
    meta?: Record<string, unknown>,
  ): Response<ApiSuccessPayload<T>> {
    const payload: ApiSuccessPayload<T> = {
      success: true,
      message,
      data,
      ...(meta ? { meta } : {}),
    };
    return res.status(statusCode).json(payload);
  }

  public static created<T>(
    res: Response,
    data: T,
    message = 'Created successfully',
  ): Response<ApiSuccessPayload<T>> {
    return ApiResponse.success(res, data, message, 201);
  }
}
