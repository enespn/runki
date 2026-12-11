/** A single GPS sample. `timestamp` is epoch milliseconds. */
export type GpsFix = {
  latitude: number;
  longitude: number;
  accuracy: number | null;
  timestamp: number;
  /** Android: the position comes from a mock provider (developer option / spoofing app). */
  mocked?: boolean;
  /** Device-reported ground speed in m/s (null/undefined when unavailable). */
  speed?: number | null;
};

export type FixRejection = 'accuracy' | 'stale' | 'jump' | 'jitter';
/** `sim` is the dev-only simulated movement feed. */
export type FixSource = 'task' | 'watch' | 'sim';

/** Debug counters, kept in the persisted session so every fix source contributes. */
export type RunStats = {
  received: number;
  accepted: number;
  rejected: Record<FixRejection | 'paused', number>;
  lastSource: FixSource | null;
  /** Fixes ignored because they were not newer than the newest one already seen (task/watch overlap). */
  duplicates: number;
  /** Every fix delivered per source, duplicates included. */
  bySource: Record<FixSource, number>;
  /** Last distinct position (moved at least a few meters from the previous distinct one). */
  lastPosition: { latitude: number; longitude: number } | null;
  /** Device clock when the position last changed (ms). */
  lastMovedAt: number | null;
  lastMocked: boolean | null;
  /** Timestamp reported by the newest fix (ms). */
  lastFixTimestamp: number | null;
  /** Device clock when the newest fix was processed (ms). */
  lastReceivedAt: number | null;
};

export type FixDecision =
  { accepted: true; distance: number } | { accepted: false; reason: FixRejection; distance: number };

export type RunStatus = 'running' | 'paused';

/** `t` is the fix timestamp, `r` the device clock when it was processed (absent in old sessions). */
export type PaceSample = { t: number; d: number; r?: number };

/** Complete, serializable state of an in-progress run. */
export type RunSession = {
  clientId: string;
  pathId: number;
  status: RunStatus;
  startedAt: number;
  /** Active milliseconds accumulated in finished (paused/closed) segments. */
  activeMs: number;
  /** Start of the current running segment, or null while paused. */
  segmentStartedAt: number | null;
  /** Total accepted distance in meters. */
  distance: number;
  /** Last accepted anchor fix of the current segment. */
  anchor: GpsFix | null;
  jumpStreak: number;
  lastAccuracy: number | null;
  /** Recent (time, cumulative distance) samples used for the current pace. */
  trail: PaceSample[];
  /** Optional: absent in sessions stored by older builds. */
  stats?: RunStats;
  updatedAt: number;
};

export type RunSummary = {
  clientId: string;
  pathId: number;
  distance: number;
  /** Active seconds (pauses excluded), whole number. */
  duration: number;
  startedAt: number;
  endedAt: number;
};
