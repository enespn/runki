import AsyncStorage from '@react-native-async-storage/async-storage';

import { scopedKey } from '@/services/storage/userScope';
import type { Path } from '@/types';

import { removeCachedPath, parseCache, upsertCachedPath } from '../logic/pathCacheLogic';

export const STORAGE_KEY_PATH_CACHE = 'runki.pathCache.v1';

// Serialises read-modify-write so concurrent updates do not clobber each other.
let queue: Promise<unknown> = Promise.resolve();

export async function readPathCache(): Promise<Path[]> {
  try {
    const key = await scopedKey(STORAGE_KEY_PATH_CACHE);
    if (!key) return [];
    return parseCache(await AsyncStorage.getItem(key));
  } catch {
    return [];
  }
}

function update(fn: (cache: Path[]) => Path[]): Promise<void> {
  const task = queue.then(async () => {
    const key = await scopedKey(STORAGE_KEY_PATH_CACHE);
    if (!key) return;
    await AsyncStorage.setItem(key, JSON.stringify(fn(await readPathCache())));
  });
  queue = task.catch(() => undefined);
  return task.catch(() => undefined);
}

/** The full list from the server is authoritative: it replaces the cache. */
export function writePathCache(paths: readonly Path[]): Promise<void> {
  return update(() => [...paths]);
}

export function cachePath(path: Path): Promise<void> {
  return update((cache) => upsertCachedPath(cache, path));
}

export function uncachePath(id: number): Promise<void> {
  return update((cache) => removeCachedPath(cache, id));
}
