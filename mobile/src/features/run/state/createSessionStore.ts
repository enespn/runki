import type { RunSession } from '../logic/types';

type Listener = (session: RunSession | null) => void;

export type SessionStorage = {
  read: () => Promise<RunSession | null>;
  write: (session: RunSession | null) => Promise<void>;
};

export type SessionStore = {
  mutate: (fn: (current: RunSession | null) => RunSession | null) => Promise<RunSession | null>;
  load: () => Promise<RunSession | null>;
  subscribe: (listener: Listener) => () => void;
};

/**
 * Single writer for the active run. Every change (GPS batches from the background task and the
 * foreground watcher, pause/resume, heartbeat) is serialized, applied to the persisted session and
 * broadcast, so the UI and the tracking sources can never overwrite each other.
 * Storage is injected so the store can be exercised without React Native.
 */
export function createSessionStore(storage: SessionStorage): SessionStore {
  const listeners = new Set<Listener>();
  let queue: Promise<unknown> = Promise.resolve();

  return {
    mutate(fn) {
      const task = queue.then(async () => {
        const next = fn(await storage.read());
        await storage.write(next);
        listeners.forEach((l) => l(next));
        return next;
      });
      queue = task.catch(() => undefined);
      return task;
    },
    load: () => queue.then(() => storage.read()),
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
