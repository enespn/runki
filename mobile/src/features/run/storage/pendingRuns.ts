import AsyncStorage from '@react-native-async-storage/async-storage';

import { scopedKey } from '@/services/storage/userScope';
import type { CreateRunInput } from '@/types';

import { STORAGE_KEY_PENDING_RUNS } from '../constants';

/** A finished run that has not been accepted by the server yet. */
export type PendingRun = {
  pathId: number;
  input: CreateRunInput;
  createdAt: number;
  attempts: number;
};

type Listener = (runs: PendingRun[]) => void;

const listeners = new Set<Listener>();
let queue: Promise<unknown> = Promise.resolve();

async function read(): Promise<PendingRun[]> {
  try {
    const key = await scopedKey(STORAGE_KEY_PENDING_RUNS);
    if (!key) return [];
    const raw = await AsyncStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? (parsed as PendingRun[]) : [];
  } catch {
    return [];
  }
}

function update(fn: (runs: PendingRun[]) => PendingRun[]): Promise<PendingRun[]> {
  const task = queue.then(async () => {
    const key = await scopedKey(STORAGE_KEY_PENDING_RUNS);
    if (!key) return [];
    const next = fn(await read());
    await AsyncStorage.setItem(key, JSON.stringify(next));
    listeners.forEach((l) => l(next));
    return next;
  });
  queue = task.catch(() => undefined);
  return task;
}

export function listPendingRuns(): Promise<PendingRun[]> {
  return queue.then(read);
}

/** Adds (or replaces, by client_id) a pending run. */
export function enqueuePendingRun(pathId: number, input: CreateRunInput): Promise<PendingRun[]> {
  return update((runs) => [
    ...runs.filter((r) => r.input.client_id !== input.client_id),
    { pathId, input, createdAt: Date.now(), attempts: 0 },
  ]);
}

export function removePendingRun(clientId: string): Promise<PendingRun[]> {
  return update((runs) => runs.filter((r) => r.input.client_id !== clientId));
}

export function markPendingAttempt(clientId: string): Promise<PendingRun[]> {
  return update((runs) =>
    runs.map((r) => (r.input.client_id === clientId ? { ...r, attempts: r.attempts + 1 } : r)),
  );
}

export function subscribePendingRuns(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
