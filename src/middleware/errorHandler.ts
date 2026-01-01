/**
 * Global error handler middleware
 */

import { Request, Response, NextFunction } from 'express';
import { sendErrorResponse } from '../utils/errors.js';

export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  sendErrorResponse(res, err, req.path);
}

