import { useCallback, useEffect, useState } from 'react';

import { useApi } from '@/hooks/useApi';

import { syncPendingRuns } from '../services/submitRun';
import { listPendingRuns, subscribePendingRuns, type PendingRun } from '../storage/pendingRuns';

/** Pending (unsynced) runs of one route, live, with a manual retry. */
export function usePendingRuns(pathId: number) {
  const api = useApi();
  const [runs, setRuns] = useState<PendingRun[]>([]);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    let active = true;
    void listPendingRuns().then((all) => active && setRuns(all));
    const unsubscribe = subscribePendingRuns((all) => setRuns(all));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const retry = useCallback(async () => {
    setRetrying(true);
    try {
      await syncPendingRuns(api.runs);
    } finally {
      setRetrying(false);
    }
  }, [api]);

  return { pending: runs.filter((r) => r.pathId === pathId), retrying, retry };
}
