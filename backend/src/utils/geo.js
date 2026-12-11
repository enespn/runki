/**
 * Geo helpers. Conventions (frontend must match):
 *  - Coordinates are degrees: { lat: [-90,90], lng: [-180,180] }.
 *  - Distances are METERS. Earth is a sphere with R = 6371000 m.
 *  - Route progress is interpolated along the GREAT CIRCLE (geodesic on a sphere)
 *    between start and end, consistent with the haversine distance.
 */
const EARTH_RADIUS_M = 6371000;
const toRad = (d) => (d * Math.PI) / 180;
const toDeg = (r) => (r * 180) / Math.PI;

/** Haversine distance in meters between two {lat,lng} points. */
function haversineDistance(a, b) {
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Point at `fraction` (clamped to [0,1]) of the great-circle path from start to end.
 * 0 -> start, 1 -> end. Returns { lat, lng } in degrees (lng in [-180,180]).
 * Phase 1 usage: fraction = completed_distance / total_distance.
 */
function interpolateGreatCircle(start, end, fraction) {
  const f = Math.min(1, Math.max(0, fraction));
  if (f === 0) return { lat: start.lat, lng: start.lng };
  if (f === 1) return { lat: end.lat, lng: end.lng };

  const lat1 = toRad(start.lat);
  const lng1 = toRad(start.lng);
  const lat2 = toRad(end.lat);
  const lng2 = toRad(end.lng);

  const h =
    Math.sin((lat2 - lat1) / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin((lng2 - lng1) / 2) ** 2;
  const d = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  if (d === 0) return { lat: start.lat, lng: start.lng };

  const A = Math.sin((1 - f) * d) / Math.sin(d);
  const B = Math.sin(f * d) / Math.sin(d);
  const x = A * Math.cos(lat1) * Math.cos(lng1) + B * Math.cos(lat2) * Math.cos(lng2);
  const y = A * Math.cos(lat1) * Math.sin(lng1) + B * Math.cos(lat2) * Math.sin(lng2);
  const z = A * Math.sin(lat1) + B * Math.sin(lat2);

  return {
    lat: toDeg(Math.atan2(z, Math.sqrt(x * x + y * y))),
    lng: toDeg(Math.atan2(y, x)),
  };
}

module.exports = { EARTH_RADIUS_M, haversineDistance, interpolateGreatCircle };
