import { useFocusEffect } from 'expo-router';
import { useCallback, useRef, useState } from 'react';

import { useApi } from '@/hooks/useApi';
import type { RunWithPath } from '@/types';

const PAGE_SIZE = 20;

type RunHistoryState = {
  runs: RunWithPath[];
  /** First page or pull-to-refresh in flight. */
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  hasMore: boolean;
  refresh: () => void;
  loadMore: () => void;
};

/** Cursor-paged run history, reloaded from the start whenever the screen gains focus. */
export function useRunHistory(): RunHistoryState {
  const api = useApi();
  const [runs, setRuns] = useState<RunWithPath[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const busy = useRef(false);

  const refresh = useCallback(async () => {
    const id = ++requestId.current;
    busy.current = true;
    setLoading(true);
    setLoadingMore(false);
    setError(null);
    try {
      const page = await api.runs.history({ limit: PAGE_SIZE });
      if (id !== requestId.current) return;
      setRuns(page.items);
      setCursor(page.next_cursor);
    } catch (err) {
      if (id === requestId.current) setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      if (id === requestId.current) {
        setLoading(false);
        busy.current = false;
      }
    }
  }, [api]);

  const loadMore = useCallback(async () => {
    if (!cursor || busy.current) return;
    const id = requestId.current;
    busy.current = true;
    setLoadingMore(true);
    setError(null);
    try {
      const page = await api.runs.history({ limit: PAGE_SIZE, before: cursor });
      if (id !== requestId.current) return;
      setRuns((prev) => {
        const known = new Set(prev.map((r) => r.id));
        return [...prev, ...page.items.filter((r) => !known.has(r.id))];
      });
      setCursor(page.next_cursor);
    } catch (err) {
      if (id === requestId.current) setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      if (id === requestId.current) {
        setLoadingMore(false);
        busy.current = false;
      }
    }
  }, [api, cursor]);

  useFocusEffect(
    useCallback(() => {
      void refresh();
    }, [refresh]),
  );

  return {
    runs,
    loading,
    loadingMore,
    error,
    hasMore: cursor != null,
    refresh: () => void refresh(),
    loadMore: () => void loadMore(),
  };
}
