import { useEffect, useState } from 'react';

import { SEARCH_DEBOUNCE_MS, SEARCH_MIN_CHARS } from '@/constants/map';
import { useApi } from '@/hooks/useApi';
import type { Place } from '@/types';

type Settled = { query: string; results: Place[]; error: string | null };

/** Debounced place search. Idle until the trimmed query has at least SEARCH_MIN_CHARS chars. */
export function usePlaceSearch(query: string) {
  const api = useApi();
  const trimmed = query.trim();
  const enabled = trimmed.length >= SEARCH_MIN_CHARS;
  const [settled, setSettled] = useState<Settled | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      try {
        const results = await api.geocode.search(trimmed);
        if (!cancelled) setSettled({ query: trimmed, results, error: null });
      } catch (err) {
        if (!cancelled) {
          setSettled({
            query: trimmed,
            results: [],
            error: err instanceof Error ? err.message : 'Search failed.',
          });
        }
      }
    }, SEARCH_DEBOUNCE_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [enabled, trimmed, api]);

  const isCurrent = enabled && settled?.query === trimmed;
  return {
    enabled,
    loading: enabled && !isCurrent,
    results: isCurrent ? settled.results : [],
    error: isCurrent ? settled.error : null,
  };
}
