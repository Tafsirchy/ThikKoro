import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { ZodError } from 'zod';
import { logger } from '../config/logger.js';
import { AppError } from '../shared/errors.js';
import type { ApiErrorEnvelope } from '../shared/http.js';

export function notFoundHandler(req: Request, res: Response): void {
  const payload: ApiErrorEnvelope = {
    success: false,
    error: {
      code: 'ROUTE_NOT_FOUND',
      message: `Endpoint not found: ${req.method} ${req.originalUrl}`,
      requestId: req.requestId,
    },
  };
  res.status(404).json(payload);
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'An unexpected error occurred.';
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
    details = err.details;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Validation failed.';
    details = err.flatten().fieldErrors;
  } else if (err instanceof multer.MulterError) {
    statusCode = 400;
    code = 'UPLOAD_ERROR';
    message = err.code === 'LIMIT_FILE_SIZE' ? 'Uploaded file exceeds maximum allowed size.' : err.message;
  } else if (typeof err === 'object' && err !== null && 'code' in err) {
    const prismaCode = (err as { code?: string }).code;
    if (prismaCode === 'P2002') {
      statusCode = 409;
      code = 'UNIQUE_CONSTRAINT';
      message = 'A record with this unique value already exists.';
    } else if (prismaCode === 'P2025') {
      statusCode = 404;
      code = 'NOT_FOUND';
      message = 'Requested record was not found.';
    }
  }

  if (statusCode >= 500) {
    logger.error(
      'Unhandled API error',
      {
        method: req.method,
        path: req.originalUrl,
        error: err instanceof Error ? err.message : String(err),
        stack: err instanceof Error ? err.stack : undefined,
      },
      req.requestId,
    );
  }

  const payload: ApiErrorEnvelope = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
      requestId: req.requestId,
    },
  };
  res.status(statusCode).json(payload);
}
