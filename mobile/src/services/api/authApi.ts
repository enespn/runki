import type { ApiSuccess, AuthResult, RegisterResult, SessionResult, User } from '@/types';

import type { ApiClient } from './client';

/**
 * `publicClient` talks to endpoints that must not carry (or retry with) an access token;
 * `client` is the authenticated one.
 */
export function createAuthApi(publicClient: ApiClient, client: ApiClient) {
  return {
    google: async (idToken: string) =>
      (await publicClient.post<ApiSuccess<AuthResult>>('/api/auth/google', { id_token: idToken })).data,
    login: async (email: string, password: string) =>
      (await publicClient.post<ApiSuccess<SessionResult>>('/api/auth/login', { email, password })).data,
    register: async (email: string, password: string, name: string) =>
      (await publicClient.post<ApiSuccess<RegisterResult>>('/api/auth/register', { email, password, name })).data,
    verifyRegistration: async (email: string, code: string, password: string) =>
      (await publicClient.post<ApiSuccess<SessionResult>>('/api/auth/register/verify', { email, code, password })).data,
    resendRegistrationCode: async (email: string) => {
      await publicClient.post<ApiSuccess<null>>('/api/auth/register/resend', { email });
    },
    forgotPassword: async (email: string) => {
      await publicClient.post<ApiSuccess<null>>('/api/auth/password/forgot', { email });
    },
    resetPassword: async (email: string, code: string, newPassword: string) =>
      (
        await publicClient.post<ApiSuccess<SessionResult>>('/api/auth/password/reset', {
          email,
          code,
          new_password: newPassword,
        })
      ).data,
    refresh: async (refreshToken: string) =>
      (await publicClient.post<ApiSuccess<AuthResult>>('/api/auth/refresh', { refresh_token: refreshToken })).data,
    logout: async (refreshToken: string) => {
      await publicClient.post<ApiSuccess<null>>('/api/auth/logout', { refresh_token: refreshToken });
    },
    me: async () => (await client.get<ApiSuccess<User>>('/api/me')).data,
    deleteAccount: async () => {
      await client.delete<ApiSuccess<null>>('/api/me');
    },
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;
