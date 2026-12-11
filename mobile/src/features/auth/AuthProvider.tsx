import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';

import {
  LEGACY_STORAGE_KEYS,
  STORAGE_KEY_ACTIVE_RUN,
  STORAGE_KEY_PENDING_RUNS,
} from '@/features/run/constants';
import { STORAGE_KEY_PATH_CACHE } from '@/features/paths/storage/pathCache';
import { ApiError, api, session } from '@/services/api';
import { clearUserData, removeLegacyKeys, setStorageUser } from '@/services/storage/userScope';
import type { SessionResult, User } from '@/types';

import { AuthContext, type AuthContextValue, type AuthStatus } from './AuthContext';
import { requestGoogleIdToken, signOutOfGoogle } from './services/googleSignIn';
import { clearPendingPassword } from './state/pendingPassword';
import { readCachedUser, writeCachedUser } from './storage/cachedUser';
import { DEACTIVATED_MESSAGE } from './utils/authErrors';

type AuthState = { status: AuthStatus; user: User | null };

async function applySignedIn(user: User): Promise<AuthState> {
  await setStorageUser(user.id);
  await writeCachedUser(user);
  return { status: 'signedIn', user };
}

async function applySignedOut(): Promise<AuthState> {
  await setStorageUser(null);
  await writeCachedUser(null);
  return { status: 'signedOut', user: null };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    status: 'loading',
    user: null,
  });

  // Restore the session on launch.
  useEffect(() => {
    let active = true;
    const finish = (next: AuthState) => {
      if (active) setState(next);
    };

    void (async () => {
      try {
        await removeLegacyKeys(LEGACY_STORAGE_KEYS).catch(() => undefined);
        if (!(await session.getRefreshToken())) {
          finish(await applySignedOut());
          return;
        }
        try {
          // getAccessToken refreshes (single-flight); null means the server rejected the refresh token.
          const token = await session.getAccessToken();
          if (!token) {
            finish(await applySignedOut());
            return;
          }
          finish(await applySignedIn(await api.auth.me()));
        } catch (err) {
          if (err instanceof ApiError && err.status === 401) {
            finish(await applySignedOut());
            return;
          }
          // Offline or server trouble: keep the session and open with the last known profile.
          const cached = await readCachedUser();
          if (cached) {
            await setStorageUser(cached.id);
            finish({ status: 'signedIn', user: cached });
          } else {
            finish({ status: 'signedOut', user: null });
          }
        }
      } catch {
        finish({ status: 'signedOut', user: null });
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  // The server rejected our refresh token (revoked / expired / reuse detected).
  useEffect(
    () =>
      session.subscribeExpired(() => {
        void applySignedOut().then(setState);
      }),
    [],
  );

  /** Stores the token pair and flips the app to signed-in. Leaves no half-open session on failure. */
  const applyAuthResult = useCallback(async (result: SessionResult) => {
    try {
      await session.setTokens(result);
      setState(await applySignedIn(result.user));
    } catch (err) {
      await session.clear().catch(() => undefined);
      throw err;
    }
  }, []);

  const signInWithEmail = useCallback(
    async (email: string, password: string) => {
      await applyAuthResult(await api.auth.login(email, password));
    },
    [applyAuthResult],
  );

  const signUpWithEmail = useCallback(
    async (email: string, password: string, name: string) => {
      const result = await api.auth.register(email, password, name);
      if ('status' in result) return 'verificationRequired' as const;
      await applyAuthResult(result);
      return 'signedIn' as const;
    },
    [applyAuthResult],
  );

  const verifyEmail = useCallback(
    async (email: string, code: string, password: string) => {
      await applyAuthResult(await api.auth.verifyRegistration(email, code, password));
    },
    [applyAuthResult],
  );

  const resendVerificationCode = useCallback(async (email: string) => {
    await api.auth.resendRegistrationCode(email);
  }, []);

  const requestPasswordReset = useCallback(async (email: string) => {
    await api.auth.forgotPassword(email);
  }, []);

  const resetPassword = useCallback(
    async (email: string, code: string, newPassword: string) => {
      await applyAuthResult(await api.auth.resetPassword(email, code, newPassword));
    },
    [applyAuthResult],
  );

  const signInWithGoogle = useCallback(async () => {
    const idToken = await requestGoogleIdToken();
    if (!idToken) return false;
    try {
      await applyAuthResult(await api.auth.google(idToken));
      return true;
    } catch (err) {
      await session.clear().catch(() => undefined);
      await signOutOfGoogle();
      if (err instanceof ApiError) {
        if (err.status === 403 && err.code === 'ACCOUNT_DEACTIVATED') throw new Error(DEACTIVATED_MESSAGE);
        if (err.status === 403) throw new Error('Your Google email address is not verified.');
        if (err.status === 503) throw new Error('Sign-in is not available on the server right now.');
        if (err.status === 401) throw new Error('Google sign-in was rejected. Please try again.');
        if (err.status === 429) throw new Error('Too many attempts. Try again later.');
        if (err.status === 0) throw new Error(err.message);
      }
      throw new Error('Could not sign you in. Please try again.');
    }
  }, [applyAuthResult]);

  const endSession = useCallback(async () => {
    clearPendingPassword();
    await session.clear().catch(() => undefined);
    await signOutOfGoogle();
    setState(await applySignedOut());
  }, []);

  const signOut = useCallback(async () => {
    const refreshToken = await session.getRefreshToken().catch(() => null);
    if (refreshToken) await api.auth.logout(refreshToken).catch(() => undefined);
    await endSession();
  }, [endSession]);

  const deleteAccount = useCallback(async () => {
    const userId = state.user?.id;
    await api.auth.deleteAccount();
    if (userId) {
      await clearUserData(userId, [
        STORAGE_KEY_ACTIVE_RUN,
        STORAGE_KEY_PENDING_RUNS,
        STORAGE_KEY_PATH_CACHE,
      ]).catch(() => undefined);
    }
    await endSession();
  }, [endSession, state.user?.id]);

  const value = useMemo<AuthContextValue>(
    () => ({
      ...state,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      verifyEmail,
      resendVerificationCode,
      requestPasswordReset,
      resetPassword,
      signOut,
      deleteAccount,
    }),
    [
      state,
      signInWithGoogle,
      signInWithEmail,
      signUpWithEmail,
      verifyEmail,
      resendVerificationCode,
      requestPasswordReset,
      resetPassword,
      signOut,
      deleteAccount,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
