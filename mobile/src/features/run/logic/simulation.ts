import { destinationPoint } from '@/utils/geo';
import type { LatLng } from '@/types';

import type { GpsFix } from './types';

export const SIM_SPEED_MPS = 3;
export const SIM_INTERVAL_MS = 1000;
export const SIM_ACCURACY_M = 5;
export const SIM_BEARING_DEG = 45;
/** Used when there is no known position at all (dev only). */
export const SIM_FALLBACK_ORIGIN: LatLng = { latitude: 41.0082, longitude: 28.9784 };

export type Simulator = { next: (now: number) => GpsFix };

/** Dev-only: moves in a constant direction at a constant speed, one fix per `next()` call. */
export function createSimulator(origin: LatLng): Simulator {
  let position: LatLng = origin;
  let lastAt: number | null = null;
  return {
    next(now) {
      const dt = lastAt == null ? 0 : Math.max(0, now - lastAt) / 1000;
      lastAt = now;
      position = dt > 0 ? destinationPoint(position, SIM_BEARING_DEG, SIM_SPEED_MPS * dt) : position;
      return { ...position, accuracy: SIM_ACCURACY_M, timestamp: now, mocked: false };
    },
  };
}
