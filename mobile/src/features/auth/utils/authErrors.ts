/** Which part of the auth flow a request belongs to; the same status can mean different things. */
export type AuthAction = 'login' | 'register' | 'verify' | 'resend' | 'forgot' | 'reset';

export type AuthErrorKind =
  | 'emailExists'
  | 'emailNotVerified'
  | 'useGoogleOrReset'
  | 'invalidCode'
  | 'tooManyAttempts'
  | 'accountDeactivated'
  | 'other';

export const DEACTIVATED_MESSAGE = 'This account has been deactivated. Contact support to restore it.';

export type MappedAuthError = { kind: AuthErrorKind; message: string };

type ErrorLike = { status?: unknown; code?: unknown; message?: unknown };

/** Maps a backend failure (status + `code`) to a message the user can act on. Duck-typed to stay pure. */
export function mapAuthError(err: unknown, action: AuthAction): MappedAuthError {
  const { status, code, message } = (typeof err === 'object' && err !== null ? err : {}) as ErrorLike;
  const text = typeof message === 'string' ? message : '';

  if (status === 0) return { kind: 'other', message: text || 'Could not reach the server.' };
  if (code === 'EMAIL_EXISTS') {
    return {
      kind: 'emailExists',
      message: 'This e-mail is already registered. Sign in or reset your password.',
    };
  }
  if (code === 'EMAIL_NOT_VERIFIED') {
    return { kind: 'emailNotVerified', message: 'Please verify your e-mail address first.' };
  }
  if (code === 'USE_GOOGLE_OR_RESET') {
    return {
      kind: 'useGoogleOrReset',
      message:
        'This account uses Google sign-in. Continue with Google or set a password via Forgot password.',
    };
  }
  if (code === 'INVALID_CODE') {
    return { kind: 'invalidCode', message: 'That code is incorrect or has expired. Check it and try again.' };
  }
  if (code === 'ACCOUNT_DEACTIVATED') return { kind: 'accountDeactivated', message: DEACTIVATED_MESSAGE };
  if (code === 'TOO_MANY_ATTEMPTS' && action === 'login') {
    return { kind: 'other', message: 'Too many attempts. Try again later.' };
  }
  if (code === 'TOO_MANY_ATTEMPTS') {
    return {
      kind: 'tooManyAttempts',
      message: 'Too many wrong attempts. That code is no longer valid. Request a new code.',
    };
  }
  if (status === 429 || code === 'TOO_MANY_REQUESTS') {
    return { kind: 'other', message: 'Too many requests. Please wait a moment and try again.' };
  }
  if (status === 401 && action === 'login') {
    return { kind: 'other', message: 'Invalid e-mail or password.' };
  }
  if (status === 400 && text) return { kind: 'other', message: text };
  if (status === 503) return { kind: 'other', message: 'This is not available on the server right now.' };
  return { kind: 'other', message: 'Something went wrong. Please try again.' };
}
