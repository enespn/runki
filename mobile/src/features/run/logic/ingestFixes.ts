import type { SessionStore } from '../state/createSessionStore';
import { applyFixes } from './runSession';
import type { FixSource, GpsFix, RunSession } from './types';

/**
 * The one path every GPS source (background task, foreground watcher, dev simulation) uses to
 * feed the run. While the dev simulation is on, real sources are ignored so they cannot mix in.
 */
export function ingestFixes(
  store: SessionStore,
  fixes: readonly GpsFix[],
  source: FixSource,
  simulating: boolean,
  now: () => number = Date.now,
): Promise<RunSession | null> {
  if (simulating !== (source === 'sim')) return store.load();
  return store.mutate((session) => (session ? applyFixes(session, fixes, now(), source) : session));
}
