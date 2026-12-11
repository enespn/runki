import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { evaluateFix } from './gpsFilter';
import { applyFixes, createSession } from './runSession';
import type { GpsFix } from './types';

const T0 = 1_700_000_000_000;
const M_PER_DEG_LAT = 111_195;
const START = { latitude: 36.88, longitude: 30.7 };

/** Small deterministic PRNG (mulberry32) so the scenarios are reproducible. */
function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Scenario = {
  speed: number;
  seconds: number;
  accuracy: number;
  noise: number;
  /** Report `coords.speed` the way a device does (true speed). Omit to emulate a null speed. */
  reportSpeed: boolean;
  seed: number;
};

/** Heads north at `speed`, one fix every 2 s, independent uniform +-noise on each axis. Returns metres counted. */
function simulateDistance(s: Scenario): number {
  const rand = rng(s.seed);
  const cosLat = Math.cos((START.latitude * Math.PI) / 180);
  const noise = () => (rand() * 2 - 1) * s.noise;
  let session = createSession('id', 1, T0);
  for (let t = 2; t <= s.seconds; t += 2) {
    const northM = s.speed * t + noise();
    const eastM = noise();
    const fix: GpsFix = {
      latitude: START.latitude + northM / M_PER_DEG_LAT,
      longitude: START.longitude + eastM / (M_PER_DEG_LAT * cosLat),
      accuracy: s.accuracy,
      timestamp: T0 + t * 1000,
      speed: s.reportSpeed ? s.speed : null,
    };
    session = applyFixes(session, [fix], fix.timestamp);
  }
  return session.distance;
}

const within = (value: number, expected: number, pct: number) =>
  assert.ok(
    Math.abs(value - expected) <= expected * pct,
    `expected ~${expected} (+-${pct * 100}%), got ${value.toFixed(0)}`,
  );

describe('GPS scenarios', () => {
  for (const reportSpeed of [false, true]) {
    const tag = reportSpeed ? 'with device speed' : 'speed null';
    it(`run 3 m/s, acc 6, +-3 m (${tag}) ~900 m`, () => {
      within(
        simulateDistance({
          speed: 3,
          seconds: 300,
          accuracy: 6,
          noise: 3,
          reportSpeed,
          seed: 1,
        }),
        900,
        0.15,
      );
    });
    it(`walk 1.4 m/s, acc 15, +-6 m (${tag}) ~420 m`, () => {
      within(
        simulateDistance({
          speed: 1.4,
          seconds: 300,
          accuracy: 15,
          noise: 6,
          reportSpeed,
          seed: 2,
        }),
        420,
        0.15,
      );
    });
    it(`standing, acc 8, +-2 m (${tag}) ~0`, () => {
      assert.ok(
        simulateDistance({
          speed: 0,
          seconds: 300,
          accuracy: 8,
          noise: 2,
          reportSpeed,
          seed: 3,
        }) < 20,
      );
    });
    it(`standing, acc 35, +-15 m (${tag}) 0`, () => {
      assert.ok(
        simulateDistance({
          speed: 0,
          seconds: 300,
          accuracy: 35,
          noise: 15,
          reportSpeed,
          seed: 4,
        }) < 20,
      );
    });
    it(`car 20 m/s (${tag}) is rejected`, () => {
      assert.ok(
        simulateDistance({
          speed: 20,
          seconds: 300,
          accuracy: 6,
          noise: 3,
          reportSpeed,
          seed: 5,
        }) < 100,
      );
    });
  }
});

describe('device speed', () => {
  const a: GpsFix = {
    latitude: 36.88,
    longitude: 30.7,
    accuracy: 5,
    timestamp: T0,
    speed: null,
  };
  const moved = (speed: number | null | undefined): GpsFix => ({
    ...a,
    latitude: a.latitude + 10 / M_PER_DEG_LAT,
    timestamp: T0 + 5000,
    speed,
  });

  it('treats a near-zero reported speed as jitter', () => {
    assert.equal(evaluateFix(a, moved(0.1)).accepted, false);
  });
  it('keeps the old behaviour when speed is null or missing', () => {
    assert.equal(evaluateFix(a, moved(null)).accepted, true);
    assert.equal(evaluateFix(a, moved(undefined)).accepted, true);
  });
  it('accepts real movement with a normal speed', () => {
    assert.equal(evaluateFix(a, moved(2)).accepted, true);
  });
});
