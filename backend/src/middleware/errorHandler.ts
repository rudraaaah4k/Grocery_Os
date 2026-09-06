import { Request, Response, NextFunction } from 'express';
import logger from '../config/logger';
import { IS_PROD } from '../config/env';

export interface AppError extends Error {
  statusCode?: number;
  code?: string;
}

export function errorHandler(err: AppError, _req: Request, res: Response, _next: NextFunction): void {
  const statusCode = err.statusCode || 500;
  const message = statusCode === 500 && IS_PROD ? 'Internal server error' : err.message;

  logger.error(`[${statusCode}] ${err.message}`, {
    stack: IS_PROD ? undefined : err.stack,
    code: err.code,
  });

  res.status(statusCode).json({
    error: message,
    ...(err.code && { code: err.code }),
  });
}

/**
 * Create an error with a status code for the error handler.
 */
export function createError(message: string, statusCode: number, code?: string): AppError {
  const error = new Error(message) as AppError;
  error.statusCode = statusCode;
  if (code) error.code = code;
  return error;
}
