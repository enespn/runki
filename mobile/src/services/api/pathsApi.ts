import type { ApiSuccess, CreatePathInput, Path } from '@/types';

import type { ApiClient } from './client';

// All path endpoint URLs live here only. Methods return the unwrapped `data`.
export function createPathsApi(client: ApiClient) {
  return {
    list: async () => (await client.get<ApiSuccess<Path[]>>('/api/paths')).data,
    get: async (id: number) => (await client.get<ApiSuccess<Path>>(`/api/paths/${id}`)).data,
    create: async (input: CreatePathInput) =>
      (await client.post<ApiSuccess<Path>>('/api/paths', input)).data,
    rename: async (id: number, name: string) =>
      (await client.patch<ApiSuccess<Path>>(`/api/paths/${id}`, { name })).data,
    remove: async (id: number) =>
      (await client.delete<ApiSuccess<{ id: number }>>(`/api/paths/${id}`)).data,
  };
}

export type PathsApi = ReturnType<typeof createPathsApi>;
