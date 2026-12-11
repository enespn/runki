import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useApi } from '@/hooks/useApi';
import type { Path } from '@/types';

import { decideFallback } from '../logic/pathCacheLogic';
import { readPathCache, uncachePath, writePathCache } from '../storage/pathCache';

type PathsState = {
  paths: Path[];
  loading: boolean;
  error: string | null;
  offline: boolean;
  reload: () => void;
  remove: (id: number) => Promise<void>;
};

/** Loads the user's paths every time the screen gains focus. */
export function usePaths(): PathsState {
  const api = useApi();
  const [paths, setPaths] = useState<Path[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const fresh = await api.paths.list();
      setPaths(fresh);
      setOffline(false);
      void writePathCache(fresh);
    } catch (err) {
      const cached = decideFallback(err) === 'use-cache' ? await readPathCache() : [];
      if (cached.length > 0) {
        setPaths(cached);
        setOffline(true);
      } else {
        setError(err instanceof Error ? err.message : 'Something went wrong.');
      }
    } finally {
      setLoading(false);
    }
  }, [api]);

  const remove = useCallback(
    async (id: number) => {
      await api.paths.remove(id);
      setPaths((prev) => prev.filter((p) => p.id !== id));
      void uncachePath(id);
    },
    [api],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { paths, loading, error, offline, reload: () => void load(), remove };
}
