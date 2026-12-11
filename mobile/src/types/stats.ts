import type { Run } from './run';

/** A run enriched with the route it belongs to (history and stats endpoints). */
export type RunWithPath = Run & {
  path_name: string;
  path_end_label?: string | null;
};

export type WeeklyBucket = {
  /** Monday of the week, "YYYY-MM-DD" in the requested time zone. */
  week_start: string;
  /** meters */
  distance: number;
  runs: number;
};

/** GET /api/stats. Distances in meters, durations in seconds. */
export type Stats = {
  totals: {
    distance: number;
    duration: number;
    runs: number;
    paths_completed: number;
    paths_active: number;
  };
  this_week: { distance: number; runs: number };
  longest_run: RunWithPath | null;
  best_pace_sec_per_km: number | null;
  current_streak_days: number;
  /** Last 12 weeks, oldest first. */
  weekly: WeeklyBucket[];
};

/** GET /api/runs. `next_cursor` is opaque; pass it back as `before`. */
export type RunHistoryPage = {
  items: RunWithPath[];
  next_cursor: string | null;
};
