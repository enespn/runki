import type { User } from './user';

/** Token pair returned by `/api/auth/google` and `/api/auth/refresh`. */
export type AuthTokens = {
  access_token: string;
  refresh_token: string;
  /** Access token lifetime in seconds. */
  expires_in: number;
};

/** Session returned by every sign-in style endpoint (e-mail, password reset, Google). */
export type SessionResult = AuthTokens & {
  user: User;
};

export type AuthResult = SessionResult & {
  is_new_user: boolean;
};

/** `/api/auth/register` either asks for the e-mailed code or, for a verified account, signs in. */
export type RegisterResult = { status: 'verification_required'; email: string } | SessionResult;
