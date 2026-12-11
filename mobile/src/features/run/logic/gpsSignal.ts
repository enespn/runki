import {
  GPS_FRESH_FIX_MS,
  GPS_MAX_ACCURACY_M,
  SIGNAL_EXCELLENT_MAX_M,
  SIGNAL_GOOD_MAX_M,
} from '../constants';

export type GpsSignalLevel = 'searching' | 'weak' | 'good' | 'excellent';

/** Maps horizontal accuracy (meters, lower is better) to a signal level. */
export function getSignalLevel(accuracy: number | null | undefined): GpsSignalLevel {
  if (accuracy == null || !Number.isFinite(accuracy) || accuracy < 0) return 'searching';
  if (accuracy <= SIGNAL_EXCELLENT_MAX_M) return 'excellent';
  if (accuracy <= SIGNAL_GOOD_MAX_M) return 'good';
  return 'weak';
}

/** Fixes above the filter limit will not be counted. */
export const isUsableAccuracy = (accuracy: number | null | undefined) =>
  accuracy != null && accuracy <= GPS_MAX_ACCURACY_M;

export type GpsHealthState = 'ok' | 'noFix' | 'static' | 'mocked';

export type GpsHealth = {
  level: GpsSignalLevel;
  state: GpsHealthState;
  /** Short explanation shown under the badge, or null when everything looks fine. */
  hint: string | null;
};

type HealthInput = {
  accuracy: number | null;
  lastReceivedAt: number | null;
  lastMovedAt: number | null;
  mocked: boolean | null;
  /** When the current running segment started; gives a new run a grace period to find a fix. */
  since: number | null;
};

/**
 * Honest GPS status for a running session: accuracy alone can read "excellent" indoors, where the
 * (Wi-Fi/fused) position is precise-looking but hardly changes, or is not updating at all.
 */
export function getGpsHealth(input: HealthInput, now: number, running: boolean): GpsHealth {
  const level = getSignalLevel(input.accuracy);
  if (!running) return { level, state: 'ok', hint: null };
  if (input.mocked) {
    return { level, state: 'mocked', hint: 'Mock location detected.' };
  }
  const reference = input.lastReceivedAt ?? input.since;
  if (input.lastReceivedAt == null && reference != null && now - reference <= GPS_FRESH_FIX_MS) {
    return { level: 'searching', state: 'ok', hint: null };
  }
  if (reference == null || now - reference > GPS_FRESH_FIX_MS) {
    return { level: 'searching', state: 'noFix', hint: 'No recent GPS update. Indoors? GPS works best outside.' };
  }
  const movedRef = Math.max(input.lastMovedAt ?? 0, input.since ?? 0);
  if (movedRef > 0 && now - movedRef > GPS_FRESH_FIX_MS) {
    return {
      level,
      state: 'static',
      hint: 'Position is not changing. Indoors? GPS works best outside.',
    };
  }
  return { level, state: 'ok', hint: null };
}
