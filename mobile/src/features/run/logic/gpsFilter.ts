import { haversineMeters } from '@/utils/geo';

import {
  GPS_GOOD_ACCURACY_M,
  GPS_MAX_ACCURACY_M,
  GPS_MAX_JUMP_STREAK,
  GPS_MAX_SPEED_MPS,
  GPS_MIN_MOVE_M,
  GPS_MOVE_NOISE_FACTOR,
  GPS_STATIONARY_SPEED_MPS,
  GPS_NOISY_MAX_SPEED_MPS,
  GPS_NOISY_MOVE_FACTOR,
} from '../constants';
import type { FixDecision, GpsFix } from './types';

/**
 * Decides whether `fix` should count towards the distance, relative to the last accepted
 * `anchor`. Pure: it never mutates anything.
 *
 * Rules (noise = the worse accuracy radius of anchor and fix):
 * - missing accuracy or accuracy > 50 m: rejected
 * - not newer than the anchor: rejected
 * - speed above 8 m/s beyond the noise allowance (a GPS jump): rejected; repeated jumps re-anchor
 * - noise <= 20 m: movement below max(3 m, 0.75 * noise) is jitter
 * - a device-reported speed (coords.speed) below 0.3 m/s means standing still: jitter (null: ignored)
 * - noise 20-50 m: movement must exceed 1.0 * noise and the implied speed must be <= 6 m/s,
 *   otherwise it is treated as jitter (indoor scatter while standing still)
 * Rejected-as-jitter fixes leave the anchor in place, so slow real movement keeps adding up.
 */
export function evaluateFix(anchor: GpsFix | null, fix: GpsFix, jumpStreak = 0): FixDecision {
  if (fix.accuracy == null || !Number.isFinite(fix.accuracy) || fix.accuracy > GPS_MAX_ACCURACY_M) {
    return { accepted: false, reason: 'accuracy', distance: 0 };
  }
  if (!anchor) return { accepted: true, distance: 0 };

  const dtSeconds = (fix.timestamp - anchor.timestamp) / 1000;
  if (!(dtSeconds > 0)) return { accepted: false, reason: 'stale', distance: 0 };

  const noise = Math.max(anchor.accuracy ?? fix.accuracy, fix.accuracy);
  const distance = haversineMeters(anchor, fix);

  if (distance > GPS_MAX_SPEED_MPS * dtSeconds + noise) {
    // Repeated "jumps" mean the anchor itself was probably the bad point: re-anchor.
    if (jumpStreak + 1 >= GPS_MAX_JUMP_STREAK) return { accepted: true, distance: 0 };
    return { accepted: false, reason: 'jump', distance };
  }

  if (fix.speed != null && fix.speed >= 0 && fix.speed < GPS_STATIONARY_SPEED_MPS) {
    return { accepted: false, reason: 'jitter', distance };
  }

  if (noise <= GPS_GOOD_ACCURACY_M) {
    if (distance < Math.max(GPS_MIN_MOVE_M, noise * GPS_MOVE_NOISE_FACTOR))
      return { accepted: false, reason: 'jitter', distance };
  } else if (
    distance <= Math.max(GPS_MIN_MOVE_M, noise * GPS_NOISY_MOVE_FACTOR) ||
    distance / dtSeconds > GPS_NOISY_MAX_SPEED_MPS
  ) {
    return { accepted: false, reason: 'jitter', distance };
  }

  return { accepted: true, distance };
}
