import { ApiError, type AuthHandler } from '@/services/api/client';
import type { AuthTokens } from '@/types';

/** Refresh slightly before the real expiry so in-flight requests do not race it. */
const EXPIRY_MARGIN_MS = 30_000;

export type SessionManagerDeps = {
  /** Exchanges a refresh token for a new pair (the server rotates the refresh token). */
  refresh: (refreshToken: string) => Promise<AuthTokens>;
  storage: {
    get: () => Promise<string | null>;
    set: (token: string) => Promise<void>;
    clear: () => Promise<void>;
  };
  now?: () => number;
};

export type SessionManager = AuthHandler & {
  /** Stores a token pair from sign-in. */
  setTokens: (tokens: AuthTokens) => Promise<void>;
  getRefreshToken: () => Promise<string | null>;
  /** Forgets everything (sign-out). Does not emit the expired event. */
  clear: () => Promise<void>;
  /** Emitted when the server rejected the refresh token: the user must sign in again. */
  subscribeExpired: (listener: () => void) => () => void;
};

/**
 * Holds the access token in memory and the refresh token in secure storage.
 * All refreshes are single-flight: the server rotates refresh tokens and treats reuse as theft,
 * so concurrent requests must share one refresh call. A network failure never ends the session.
 */
export function createSessionManager({ refresh, storage, now = Date.now }: SessionManagerDeps): SessionManager {
  let accessToken: string | null = null;
  let expiresAt = 0;
  let inFlight: Promise<string | null> | null = null;
  /** Bumped by clear()/setTokens() so a stale refresh result is discarded. */
  let generation = 0;
  const expiredListeners = new Set<() => void>();

  const isFresh = () => accessToken !== null && expiresAt - now() > EXPIRY_MARGIN_MS;

  async function store(tokens: AuthTokens): Promise<void> {
    accessToken = tokens.access_token;
    expiresAt = now() + tokens.expires_in * 1000;
    await storage.set(tokens.refresh_token);
  }

  function runRefresh(): Promise<string | null> {
    if (inFlight) return inFlight;
    const startedAt = generation;
    inFlight = (async () => {
      const refreshToken = await storage.get();
      if (!refreshToken) return null;
      try {
        const tokens = await refresh(refreshToken);
        if (startedAt !== generation) return null;
        await store(tokens);
        return tokens.access_token;
      } catch (err) {
        if (err instanceof ApiError && err.status === 401 && startedAt === generation) {
          accessToken = null;
          expiresAt = 0;
          generation += 1;
          await storage.clear();
          expiredListeners.forEach((l) => l());
          return null;
        }
        // Network/server trouble: keep the session and let the caller fail.
        throw err;
      }
    })().finally(() => {
      inFlight = null;
    });
    return inFlight;
  }

  return {
    async setTokens(tokens) {
      generation += 1;
      await store(tokens);
    },
    getRefreshToken: () => storage.get(),
    async clear() {
      generation += 1;
      accessToken = null;
      expiresAt = 0;
      await storage.clear();
    },
    async getAccessToken() {
      if (isFresh()) return accessToken;
      if (inFlight) return inFlight;
      // Only refresh when a session exists.
      if (!accessToken && !(await storage.get())) return null;
      return runRefresh();
    },
    async refreshAccessToken(staleToken) {
      // Another request may already have refreshed while this one was failing.
      if (isFresh() && accessToken !== staleToken) return accessToken;
      return runRefresh();
    },
    subscribeExpired(listener) {
      expiredListeners.add(listener);
      return () => {
        expiredListeners.delete(listener);
      };
    },
  };
}
