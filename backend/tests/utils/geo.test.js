const test = require("node:test");
const assert = require("node:assert/strict");
const { haversineDistance, interpolateGreatCircle } = require("../../src/utils/geo");

const close = (a, b, eps) => assert.ok(Math.abs(a - b) <= eps, `${a} !~ ${b} (eps ${eps})`);

test("haversine: same point is 0", () => {
  assert.equal(haversineDistance({ lat: 41, lng: 29 }, { lat: 41, lng: 29 }), 0);
});

test("haversine: 1 degree of latitude ~ 111.19 km", () => {
  close(haversineDistance({ lat: 0, lng: 0 }, { lat: 1, lng: 0 }), 111195, 50);
});

test("haversine: London -> Paris ~ 343.5 km", () => {
  const d = haversineDistance({ lat: 51.5074, lng: -0.1278 }, { lat: 48.8566, lng: 2.3522 });
  close(d, 343500, 2000);
});

test("haversine: Istanbul -> Milan ~ 1673 km and symmetric", () => {
  const a = { lat: 41.0082, lng: 28.9784 };
  const b = { lat: 45.4642, lng: 9.19 };
  const d = haversineDistance(a, b);
  assert.ok(d > 1_650_000 && d < 1_700_000, String(d));
  close(d, haversineDistance(b, a), 1e-6);
});

test("interpolate: fraction 0 and 1 return endpoints", () => {
  const s = { lat: 41, lng: 29 };
  const e = { lat: 45, lng: 9 };
  assert.deepEqual(interpolateGreatCircle(s, e, 0), s);
  assert.deepEqual(interpolateGreatCircle(s, e, 1), e);
});

test("interpolate: fraction 0.5 is the midpoint (equal distance to both ends)", () => {
  const s = { lat: 41, lng: 29 };
  const e = { lat: 45, lng: 9 };
  const m = interpolateGreatCircle(s, e, 0.5);
  const total = haversineDistance(s, e);
  close(haversineDistance(s, m), total / 2, 1);
  close(haversineDistance(m, e), total / 2, 1);
});

test("interpolate: equator midpoint", () => {
  const m = interpolateGreatCircle({ lat: 0, lng: 0 }, { lat: 0, lng: 90 }, 0.5);
  close(m.lat, 0, 1e-9);
  close(m.lng, 45, 1e-9);
});

test("interpolate: fraction is clamped to [0,1]", () => {
  const s = { lat: 41, lng: 29 };
  const e = { lat: 45, lng: 9 };
  assert.deepEqual(interpolateGreatCircle(s, e, -3), s);
  assert.deepEqual(interpolateGreatCircle(s, e, 7), e);
});
