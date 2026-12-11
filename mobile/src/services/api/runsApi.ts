import type { ApiSuccess, CreateRunInput, CreateRunResult, Run, RunHistoryPage } from '@/types';

import type { ApiClient } from './client';

export function createRunsApi(client: ApiClient) {
  return {
    list: async (pathId: number) =>
      (await client.get<ApiSuccess<Run[]>>(`/api/paths/${pathId}/runs`)).data,
    /** All of the user's runs, newest first, paged with an opaque cursor. */
    history: async (params: { limit?: number; before?: string | null } = {}) => {
      const query = new URLSearchParams();
      if (params.limit) query.set('limit', String(params.limit));
      if (params.before) query.set('before', params.before);
      const qs = query.toString();
      return (await client.get<ApiSuccess<RunHistoryPage>>(`/api/runs${qs ? `?${qs}` : ''}`)).data;
    },
    create: async (pathId: number, input: CreateRunInput) =>
      (await client.post<ApiSuccess<CreateRunResult>>(`/api/paths/${pathId}/runs`, input)).data,
  };
}

export type RunsApi = ReturnType<typeof createRunsApi>;
