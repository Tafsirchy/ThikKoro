import type { Response, RequestHandler } from 'express';

export interface ApiSuccessEnvelope<T> {
  success: true;
  data: T;
  meta?: Record<string, unknown>;
}

export interface ApiErrorEnvelope {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
    requestId?: string;
  };
}

export function sendOk<T>(res: Response, data: T, meta?: Record<string, unknown>): void {
  const payload: ApiSuccessEnvelope<T> = { success: true, data };
  if (meta) payload.meta = meta;
  res.status(200).json(payload);
}

export function sendCreated<T>(res: Response, data: T, meta?: Record<string, unknown>): void {
  const payload: ApiSuccessEnvelope<T> = { success: true, data };
  if (meta) payload.meta = meta;
  res.status(201).json(payload);
}

export function asyncHandler(fn: RequestHandler): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function parsePagination(query: Record<string, unknown>): { page: number; limit: number; skip: number } {
  const rawPage = Number(query.page ?? 1);
  const rawLimit = Number(query.limit ?? 20);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(Math.floor(rawLimit), 100) : 20;
  return { page, limit, skip: (page - 1) * limit };
}

export function getParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}
