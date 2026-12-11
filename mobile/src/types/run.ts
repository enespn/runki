import type { Path } from './path';

/** distance in meters, duration in seconds, timestamps ISO strings. */
export type Run = {
  id: number;
  path_id: number;
  distance: number;
  duration: number;
  started_at: string;
  ended_at: string;
  client_id?: string | null;
  created_at: string;
};

export type CreateRunInput = {
  distance: number;
  duration: number;
  started_at: string;
  ended_at: string;
  /** UUID v4 generated when the run starts; makes retries idempotent. */
  client_id: string;
};

export type CreateRunResult = { run: Run; path: Path };
