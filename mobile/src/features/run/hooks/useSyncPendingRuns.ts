import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/features/auth/hooks/useAuth';
import { useApi } from '@/hooks/useApi';

import { syncPendingRuns } from '../services/submitRun';

/** Retries queued runs when the user is signed in, on launch and whenever the app returns to foreground. */
export function useSyncPendingRuns() {
  const { status, user } = useAuth();
  const api = useApi();

  useEffect(() => {
    if (status !== 'signedIn') return undefined;
    const run = () => {
      void syncPendingRuns(api.runs).catch(() => undefined);
    };
    run();
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => sub.remove();
  }, [status, user?.id, api]);
}
