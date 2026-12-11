import { API_TIMEOUT_MS, API_URL } from '@/constants/config';
import type { ApiErrorBody } from '@/types';

export class ApiError extends Error {
  readonly status: number;
  /** Machine-readable backend error code (e.g. `EMAIL_EXISTS`), when the server sent one. */
  readonly code?: string;

  constructor(message: string, status: number, code?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** Supplies bearer tokens and recovers from expired ones (implemented by the session manager). */
export type AuthHandler = {
  /** Current access token, refreshing first when it is about to expire. */
  getAccessToken: () => Promise<string | null>;
  /** Called after a 401. `staleToken` is the token that was rejected. Resolves to a usable token or null. */
  refreshAccessToken: (staleToken: string | null) => Promise<string | null>;
};

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type ApiClient = {
  get: <T>(path: string) => Promise<T>;
  post: <T>(path: string, body?: unknown) => Promise<T>;
  put: <T>(path: string, body?: unknown) => Promise<T>;
  patch: <T>(path: string, body?: unknown) => Promise<T>;
  delete: <T>(path: string, body?: unknown) => Promise<T>;
};

/** `auth` is omitted for public endpoints (sign-in, refresh, logout). */
export function createApiClient(auth?: AuthHandler): ApiClient {
  async function request<T>(method: Method, path: string, body?: unknown): Promise<T> {
    const token = (await auth?.getAccessToken()) ?? null;
    try {
      return await send<T>(method, path, body, token);
    } catch (err) {
      if (!(auth && err instanceof ApiError && err.status === 401)) throw err;
      const fresh = await auth.refreshAccessToken(token);
      if (!fresh) throw err;
      // Retry exactly once with the refreshed token.
      return send<T>(method, path, body, fresh);
    }
  }

  async function send<T>(method: Method, path: string, body: unknown, token: string | null): Promise<T> {
    if (!API_URL) {
      throw new ApiError('EXPO_PUBLIC_API_URL is not configured.', 0);
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), API_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(`${API_URL}${path}`, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });
    } catch (err) {
      const aborted = err instanceof Error && err.name === 'AbortError';
      throw new ApiError(
        aborted ? 'The request timed out.' : 'Could not reach the server.',
        0,
      );
    } finally {
      clearTimeout(timer);
    }

    let data: unknown = null;
    try {
      data = await response.json();
    } catch {
      // empty or non-JSON body
    }

    if (!response.ok) {
      const body = data as ApiErrorBody | null;
      const message = body?.message ?? `Request failed (${response.status}).`;
      throw new ApiError(message, response.status, body?.code);
    }

    return data as T;
  }

  return {
    get: (path) => request('GET', path),
    post: (path, body) => request('POST', path, body),
    put: (path, body) => request('PUT', path, body),
    patch: (path, body) => request('PATCH', path, body),
    delete: (path, body) => request('DELETE', path, body),
  };
}
