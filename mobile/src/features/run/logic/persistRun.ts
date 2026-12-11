import { MIN_SAVABLE_DISTANCE_M } from '../constants';
import type { RunSummary } from './types';

export type PersistRunDeps = {
  enqueue: (summary: RunSummary) => Promise<void>;
  clearSession: () => Promise<void>;
};

/** True when the run is long enough to be worth saving. */
export function isSavableRun(summary: RunSummary): boolean {
  return summary.distance >= MIN_SAVABLE_DISTANCE_M && summary.duration > 0;
}

/**
 * Queues the run durably BEFORE the active session is deleted, so a crash or storage failure in
 * between can never lose the run (re-queuing the same client_id later is idempotent server-side).
 * If enqueue throws, the session is kept.
 */
export async function persistThenClear(summary: RunSummary, deps: PersistRunDeps): Promise<void> {
  if (isSavableRun(summary)) await deps.enqueue(summary);
  await deps.clearSession();
}
