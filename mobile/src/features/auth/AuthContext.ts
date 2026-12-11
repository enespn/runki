import { createContext } from 'react';

import type { User } from '@/types';

export type AuthStatus = 'loading' | 'signedOut' | 'signedIn';

export type AuthContextValue = {
  status: AuthStatus;
  user: User | null;
  /** Resolves to false if the user cancelled the Google picker. Throws a user-presentable Error on failure. */
  signInWithGoogle: () => Promise<boolean>;
  /**
   * E-mail flows reject with the raw `ApiError` so screens can branch on `status` / `code`
   * (see `mapAuthError`). Success signs the user in unless noted.
   */
  signInWithEmail: (email: string, password: string) => Promise<void>;
  /** Resolves to 'verificationRequired' when a code was e-mailed, or 'signedIn' for an already-verified account. */
  signUpWithEmail: (
    email: string,
    password: string,
    name: string,
  ) => Promise<'verificationRequired' | 'signedIn'>;
  verifyEmail: (email: string, code: string, password: string) => Promise<void>;
  resendVerificationCode: (email: string) => Promise<void>;
  /** Always succeeds server-side (no account enumeration). */
  requestPasswordReset: (email: string) => Promise<void>;
  resetPassword: (email: string, code: string, newPassword: string) => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
};

export const AuthContext = createContext<AuthContextValue | null>(null);
