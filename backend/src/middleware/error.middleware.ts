import { Request, Response, NextFunction } from 'express';
import logger from '../utils/logger';
import { config } from '../config';

export interface CustomError extends Error {
  status?: number;
}

export const errorHandler = (
  err: CustomError,
  req: Request,
  res: Response,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  next: NextFunction
): void => {
  const status = err.status || 500;
  const message = err.message || 'An unexpected server error occurred.';

  // Log error details locally
  logger.error(`${req.method} ${req.url} - Error [${status}]: ${err.stack || message}`);

  res.status(status).json({
    success: false,
    error: status === 500 ? 'Internal Server Error' : err.name || 'Error',
    message: status === 500 && config.nodeEnv === 'production' 
      ? 'An internal error occurred. Please contact system administrators.' 
      : message,
    // Provide stack trace only in non-production environments
    stack: config.nodeEnv !== 'production' ? err.stack : undefined
  });
};

export default errorHandler;
