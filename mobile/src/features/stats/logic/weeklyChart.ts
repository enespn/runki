import type { WeeklyBucket } from '@/types';

export type ChartBar = {
  weekStart: string;
  distance: number;
  /** Bar height in px, within [minHeight, maxHeight]. */
  height: number;
  isLatest: boolean;
};

/** Scales weekly distances to bar heights; empty weeks keep a tiny stub so the axis stays readable. */
export function buildChartBars(weekly: readonly WeeklyBucket[], maxHeight: number, minHeight = 4): ChartBar[] {
  const max = weekly.reduce((m, w) => Math.max(m, w.distance), 0);
  return weekly.map((w, i) => ({
    weekStart: w.week_start,
    distance: w.distance,
    height: max > 0 && w.distance > 0 ? Math.max(minHeight, (w.distance / max) * maxHeight) : minHeight,
    isLatest: i === weekly.length - 1,
  }));
}
