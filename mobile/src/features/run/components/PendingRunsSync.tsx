import { useSyncPendingRuns } from '../hooks/useSyncPendingRuns';

/** Renders nothing; keeps queued runs syncing in the background of the app. */
export function PendingRunsSync() {
  useSyncPendingRuns();
  return null;
}
