import type { Path } from '@/types';

/** What to do with the cache after a failed API call. */
export type CacheFallback = 'use-cache' | 'drop-cache' | 'fail';

/** Network failures (no connection, timeout, backend down) surface as `ApiError` with status 0. */
export function isNetworkError(err: unknown): boolean {
  return statusOf(err) === 0;
}

/** Structural (not `instanceof`) so this module stays free of runtime imports. */
function statusOf(err: unknown): number | null {
  if (typeof err !== 'object' || err === null) return null;
  const status = (err as { status?: unknown }).status;
  return typeof status === 'number' ? status : null;
}

/**
 * Network error: show the cached copy. A real 404: the route is gone, so forget it.
 * Anything else (401, 5xx...) is a genuine failure and must not be masked by stale data.
 */
export function decideFallback(err: unknown): CacheFallback {
  if (isNetworkError(err)) return 'use-cache';
  if (statusOf(err) === 404) return 'drop-cache';
  return 'fail';
}

export function findCachedPath(cache: readonly Path[], id: number): Path | null {
  return cache.find((p) => p.id === id) ?? null;
}

/** Replaces the entry with the same id, or appends it. */
export function upsertCachedPath(cache: readonly Path[], path: Path): Path[] {
  const exists = cache.some((p) => p.id === path.id);
  return exists ? cache.map((p) => (p.id === path.id ? path : p)) : [...cache, path];
}

export function removeCachedPath(cache: readonly Path[], id: number): Path[] {
  return cache.filter((p) => p.id !== id);
}

/** Defensive parse of the persisted JSON; anything malformed becomes an empty cache. */
export function parseCache(raw: string | null): Path[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (p): p is Path => typeof p === 'object' && p !== null && typeof (p as Path).id === 'number',
    );
  } catch {
    return [];
  }
}
