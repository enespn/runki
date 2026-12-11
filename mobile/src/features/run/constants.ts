/** Thresholds for GPS filtering and run behavior. Distances in meters, times in ms unless noted. */
/** Fixes with a worse (larger) accuracy radius than this are dropped. */
export const GPS_MAX_ACCURACY_M = 50;
/** Up to this accuracy a fix counts directly (only the small jitter threshold applies). */
export const GPS_GOOD_ACCURACY_M = 20;
export const GPS_MAX_SPEED_MPS = 8;
/** Stricter speed cap for noisy (> GPS_GOOD_ACCURACY_M) fixes, to reject scatter while standing still. */
export const GPS_NOISY_MAX_SPEED_MPS = 6;
/** Minimum movement for good fixes. */
export const GPS_MIN_MOVE_M = 3;
/** Good fixes must also move more than this multiple of the accuracy radius (scales jitter filter with noise). */
export const GPS_MOVE_NOISE_FACTOR = 0.9;
/** A device-reported speed below this (m/s) means standing still; the fix is jitter. */
export const GPS_STATIONARY_SPEED_MPS = 0.3;
/** Noisy fixes need movement above this multiple of the worse accuracy radius. */
export const GPS_NOISY_MOVE_FACTOR = 1;
/** Fixes up to this much older than the segment start are still accepted (clock differences). */
export const GPS_STALE_TOLERANCE_MS = 5000;
/** After this many consecutive jump rejections, the new fix becomes the new anchor. */
export const GPS_MAX_JUMP_STREAK = 3;

/** A fix timestamped further ahead of the device clock than this is shifted back (clock skew). */
export const GPS_FUTURE_TOLERANCE_MS = 5000;
/** Position changes smaller than this do not count as "the position updated". */
export const GPS_POSITION_CHANGE_M = 1.5;
/** No fix for this long means the GPS feed is stale. */
export const GPS_FRESH_FIX_MS = 10 * 1000;

export const MIN_SAVABLE_DISTANCE_M = 50;
export const COUNTDOWN_SECONDS = 3;
export const HOLD_TO_FINISH_MS = 1500;

/** An unfinished running session older than this (since its last update) is restored as paused. */
export const STALE_SESSION_MS = 2 * 60 * 1000;
export const HEARTBEAT_MS = 10 * 1000;
export const PACE_WINDOW_MS = 30 * 1000;
/** Average pace is hidden until the run has at least this much distance and time. */
export const AVG_PACE_MIN_DISTANCE_M = 50;
export const AVG_PACE_MIN_SECONDS = 15;
/** Paces slower than 30:00 min/km are treated as standing still. */
export const PACE_MAX_SEC_PER_KM = 30 * 60;
export const PACE_TRAIL_MAX = 40;

export const SIGNAL_GOOD_MAX_M = 20;
export const SIGNAL_EXCELLENT_MAX_M = 10;

export const TRACKING_TASK_NAME = 'runki-background-location';
export const TRACKING_DISTANCE_INTERVAL_M = 5;
export const TRACKING_TIME_INTERVAL_MS = 2000;

export const STORAGE_KEY_ACTIVE_RUN = 'runki.activeRun.v1';
export const STORAGE_KEY_PENDING_RUNS = 'runki.pendingRuns.v1';

/** Un-scoped keys used before storage became per-user; removed once on upgrade. */
export const LEGACY_STORAGE_KEYS = [STORAGE_KEY_ACTIVE_RUN, STORAGE_KEY_PENDING_RUNS] as const;
