import type { LatLng } from '@/types';

// Mirrors backend/src/utils/geo.js exactly (same R, same formulas, same clamping).
export const EARTH_RADIUS_M = 6371000;

const toRad = (deg: number) => (deg * Math.PI) / 180;
const toDeg = (rad: number) => (rad * 180) / Math.PI;

/** Haversine distance in meters. */
export function haversineMeters(a: LatLng, b: LatLng): number {
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Point at `fraction` (clamped to [0,1]) along the great circle from start to end.
 * Same algorithm as backend `interpolateGreatCircle`.
 */
export function interpolateGreatCircle(start: LatLng, end: LatLng, fraction: number): LatLng {
  const f = Math.min(1, Math.max(0, fraction));
  if (f === 0) return { latitude: start.latitude, longitude: start.longitude };
  if (f === 1) return { latitude: end.latitude, longitude: end.longitude };

  const lat1 = toRad(start.latitude);
  const lng1 = toRad(start.longitude);
  const lat2 = toRad(end.latitude);
  const lng2 = toRad(end.longitude);

  const h =
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2;
  const d = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  if (d === 0) return { latitude: start.latitude, longitude: start.longitude };

  const A = Math.sin((1 - f) * d) / Math.sin(d);
  const B = Math.sin(f * d) / Math.sin(d);
  const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
  const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
  const z = A * Math.sin(lat1) + B * Math.sin(lat2);

  return {
    latitude: toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))),
    longitude: toDeg(Math.atan2(y, x)),
  };
}

/**
 * Samples the great circle from `start` to `end` into `samples + 1` points.
 * `toFraction` (0..1) truncates the line, e.g. to draw only the completed part.
 * Because every point comes from `interpolateGreatCircle`, a marker placed with the
 * same function is always exactly on this polyline.
 */
export function buildGreatCirclePath(
  start: LatLng,
  end: LatLng,
  samples = 64,
  toFraction = 1,
): LatLng[] {
  const count = Math.max(1, Math.floor(samples));
  const limit = Math.min(1, Math.max(0, toFraction));
  const points: LatLng[] = [];
  for (let i = 0; i <= count; i += 1) {
    points.push(interpolateGreatCircle(start, end, (i / count) * limit));
  }
  return points;
}

/** Point reached after travelling `meters` from `origin` along `bearingDeg` (0 = north, clockwise). */
export function destinationPoint(origin: LatLng, bearingDeg: number, meters: number): LatLng {
  const delta = meters / EARTH_RADIUS_M;
  const theta = toRad(bearingDeg);
  const lat1 = toRad(origin.latitude);
  const lng1 = toRad(origin.longitude);
  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(delta) + Math.cos(lat1) * Math.sin(delta) * Math.cos(theta),
  );
  const lng2 =
    lng1 +
    Math.atan2(
      Math.sin(theta) * Math.sin(delta) * Math.cos(lat1),
      Math.cos(delta) - Math.sin(lat1) * Math.sin(lat2),
    );
  return { latitude: toDeg(lat2), longitude: ((toDeg(lng2) + 540) % 360) - 180 };
}
