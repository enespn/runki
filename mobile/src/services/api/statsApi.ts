import type { ApiSuccess, Stats } from '@/types';

import type { ApiClient } from './client';

export function createStatsApi(client: ApiClient) {
  return {
    get: async (timeZone: string) =>
      (await client.get<ApiSuccess<Stats>>(`/api/stats?tz=${encodeURIComponent(timeZone)}`)).data,
  };
}

export type StatsApi = ReturnType<typeof createStatsApi>;
