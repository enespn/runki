import { createSessionManager } from '@/services/auth/sessionManager';
import { refreshTokenStorage } from '@/services/auth/tokenStorage';

import { createAuthApi } from './authApi';
import { createApiClient } from './client';
import { createGeocodeApi } from './geocodeApi';
import { createPathsApi } from './pathsApi';
import { createRunsApi } from './runsApi';
import { createStatsApi } from './statsApi';

const publicClient = createApiClient();

/** Late-bound: the session manager refreshes through the public auth endpoint, the client uses the manager. */
let authApi: ReturnType<typeof createAuthApi> | null = null;

export const session = createSessionManager({
  storage: refreshTokenStorage,
  refresh: (refreshToken) => {
    if (!authApi) throw new Error('Auth API is not initialised.');
    return authApi.refresh(refreshToken);
  },
});

const client = createApiClient(session);
const auth = createAuthApi(publicClient, client);
authApi = auth;

/** App-wide API modules; every authenticated call goes through the session manager. */
export const api = {
  auth,
  geocode: createGeocodeApi(client),
  paths: createPathsApi(client),
  runs: createRunsApi(client),
  stats: createStatsApi(client),
};
