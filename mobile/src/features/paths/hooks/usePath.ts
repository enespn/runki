import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useApi } from '@/hooks/useApi';
import type { Path } from '@/types';

import { decideFallback, findCachedPath } from '../logic/pathCacheLogic';
import { cachePath, readPathCache, uncachePath } from '../storage/pathCache';

/**
 * Loads a single path every time the screen gains focus. Falls back to the last synced copy
 * when the network is unavailable (`offline` is then true).
 */
export function usePath(id: number) {
  const api = useApi();
  const [path, setPath] = useState<Path | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      const fresh = await api.paths.get(id);
      setPath(fresh);
      setOffline(false);
      void cachePath(fresh);
    } catch (err) {
      const fallback = decideFallback(err);
      const cached = fallback === 'use-cache' ? findCachedPath(await readPathCache(), id) : null;
      if (cached) {
        setPath(cached);
        setOffline(true);
      } else {
        if (fallback === 'drop-cache') void uncachePath(id);
        setError(err instanceof Error ? err.message : 'Something went wrong.');
      }
    } finally {
      setLoading(false);
    }
  }, [api, id]);

  const rename = useCallback(
    async (name: string) => {
      const renamed = await api.paths.rename(id, name);
      setPath(renamed);
      void cachePath(renamed);
    },
    [api, id],
  );

  const remove = useCallback(async () => {
    await api.paths.remove(id);
    void uncachePath(id);
  }, [api, id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const reload = useCallback(() => {
    setLoading(true);
    void load();
  }, [load]);

  return { path, loading, error, offline, reload, rename, remove };
}
