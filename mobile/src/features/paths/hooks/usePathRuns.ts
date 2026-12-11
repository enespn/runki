import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useApi } from '@/hooks/useApi';
import type { Run } from '@/types';

/** Loads the run history of a path every time the screen gains focus. */
export function usePathRuns(id: number) {
  const api = useApi();
  const [runs, setRuns] = useState<Run[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setRuns(await api.runs.list(id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load runs.');
    } finally {
      setLoading(false);
    }
  }, [api, id]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { runs, loading, error, reload: () => void load() };
}
