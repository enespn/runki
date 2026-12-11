import { readActiveRun, writeActiveRun } from '../storage/activeRun';
import type { RunSession } from '../logic/types';
import { createSessionStore } from './createSessionStore';

const store = createSessionStore({ read: readActiveRun, write: writeActiveRun });

export function mutateSession(
  fn: (current: RunSession | null) => RunSession | null,
): Promise<RunSession | null> {
  return store.mutate(fn);
}

export const loadSession = store.load;
export const subscribeSession = store.subscribe;
export { store as runSessionStore };
