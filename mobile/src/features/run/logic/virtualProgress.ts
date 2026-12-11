import type { Path } from '@/types';

export type VirtualProgress = {
  /** Meters this run actually adds (clipped to what is left on the route). */
  gainedMeters: number;
  completedBefore: number;
  completedAfter: number;
  fractionBefore: number;
  fractionAfter: number;
  /** Share of the whole route covered by this run, 0..1. */
  runFraction: number;
  completesRoute: boolean;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Maps real meters run onto the route: (completed + run) / total, clipped at total. */
export function computeVirtualProgress(
  path: Pick<Path, 'completed_distance' | 'total_distance'>,
  runMeters: number,
): VirtualProgress {
  const total = Math.max(0, path.total_distance);
  const before = Math.min(total, Math.max(0, path.completed_distance));
  const run = Number.isFinite(runMeters) ? Math.max(0, runMeters) : 0;
  const gained = Math.min(run, total - before);
  const after = before + gained;
  return {
    gainedMeters: gained,
    completedBefore: before,
    completedAfter: after,
    fractionBefore: total > 0 ? clamp01(before / total) : 0,
    fractionAfter: total > 0 ? clamp01(after / total) : 0,
    runFraction: total > 0 ? clamp01(gained / total) : 0,
    completesRoute: total > 0 && after >= total - 0.5,
  };
}
