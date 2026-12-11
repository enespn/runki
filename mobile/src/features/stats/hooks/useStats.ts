import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useApi } from '@/hooks/useApi';
import type { Stats } from '@/types';
import { getDeviceTimeZone } from '@/utils/timeZone';

type StatsState = {
  stats: Stats | null;
  loading: boolean;
  error: string | null;
  reload: () => void;
};

/** Loads the user's statistics each time the screen gains focus; keeps old data while refreshing. */
export function useStats(): StatsState {
  const api = useApi();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const data = await api.stats.get(getDeviceTimeZone());
      if (id === requestId.current) setStats(data);
    } catch (err) {
      if (id === requestId.current) setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      if (id === requestId.current) setLoading(false);
    }
  }, [api]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { stats, loading, error, reload: () => void load() };
}
