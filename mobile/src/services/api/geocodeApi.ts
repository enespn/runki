import type { ApiSuccess, Place } from '@/types';

import type { ApiClient } from './client';

export function createGeocodeApi(client: ApiClient) {
  return {
    search: async (query: string, limit = 6) =>
      (
        await client.get<ApiSuccess<Place[]>>(
          `/api/geocode/search?q=${encodeURIComponent(query)}&limit=${limit}`,
        )
      ).data,
    reverse: async (lat: number, lng: number) =>
      (await client.get<ApiSuccess<Place | null>>(`/api/geocode/reverse?lat=${lat}&lng=${lng}`)).data,
  };
}

export type GeocodeApi = ReturnType<typeof createGeocodeApi>;
