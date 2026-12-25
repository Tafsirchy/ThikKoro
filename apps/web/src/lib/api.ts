export const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(/\/$/, '');
const TOKEN_KEY = 'thikkoro_token';

export class ApiClientError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string,
  ) {
    super(message);
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null): void {
  if (typeof window === 'undefined') return;
  if (token) {
    window.localStorage.setItem(TOKEN_KEY, token);
  } else {
    window.localStorage.removeItem(TOKEN_KEY);
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit & { token?: string | null } = {},
): Promise<{ data: T; meta?: Record<string, unknown> }> {
  const { token, headers, body, ...rest } = options;
  const resolvedToken = token === undefined ? getStoredToken() : token;
  const isFormData = typeof FormData !== 'undefined' && body instanceof FormData;

  const res = await fetch(`${API_BASE_URL}${path}`, {
    ...rest,
    body,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(resolvedToken ? { Authorization: `Bearer ${resolvedToken}` } : {}),
      ...(headers ?? {}),
    },
    cache: 'no-store',
  });

  const payload = (await res.json().catch(() => null)) as
    | { success: true; data: T; meta?: Record<string, unknown> }
    | { success: false; error?: { code?: string; message?: string } }
    | null;

  if (!res.ok || !payload || !payload.success) {
    const message =
      payload && !payload.success && payload.error?.message
        ? payload.error.message
        : `Request failed (${res.status})`;
    const code = payload && !payload.success && payload.error?.code ? payload.error.code : 'REQUEST_FAILED';
    throw new ApiClientError(message, res.status, code);
  }

  return { data: payload.data, meta: payload.meta };
}
