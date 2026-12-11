import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getSignalLevel } from './gpsSignal';
import {
  applyFixes,
  averagePaceSecPerKm,
  createSession,
  currentPaceSecPerKm,
  finishSession,
  getActiveSeconds,
  pauseSession,
  recoverSession,
  resumeSession,
} from './runSession';
import type { GpsFix } from './types';
import { computeVirtualProgress } from './virtualProgress';
import { evaluateFix } from './gpsFilter';

const T0 = 1_700_000_000_000;
// ~111.2 m per 0.001 degree of latitude.
const fix = (secs: number, latDeg: number, accuracy: number | null = 5): GpsFix => ({
  latitude: 40 + latDeg,
  longitude: 29,
  accuracy,
  timestamp: T0 + secs * 1000,
});

describe('evaluateFix', () => {
  it('rejects poor or missing accuracy', () => {
    assert.equal(evaluateFix(null, fix(0, 0, 60)).accepted, false);
    assert.equal(evaluateFix(null, fix(0, 0, null)).accepted, false);
  });

  it('accepts the first good fix as an anchor with zero distance', () => {
    const d = evaluateFix(null, fix(0, 0));
    assert.deepEqual(d, { accepted: true, distance: 0 });
  });

  it('rejects jumps above 8 m/s', () => {
    const d = evaluateFix(fix(0, 0), fix(2, 0.001)); // 111 m in 2 s
    assert.equal(d.accepted, false);
    assert.equal(!d.accepted && d.reason, 'jump');
  });

  it('re-anchors after repeated jumps', () => {
    const d = evaluateFix(fix(0, 0), fix(2, 0.001), 2);
    assert.deepEqual(d, { accepted: true, distance: 0 });
  });

  it('treats tiny movement as jitter', () => {
    const d = evaluateFix(fix(0, 0), fix(2, 0.00001)); // ~1.1 m
    assert.equal(!d.accepted && d.reason, 'jitter');
  });

  it('rejects non-increasing timestamps', () => {
    const d = evaluateFix(fix(5, 0), fix(5, 0.0001));
    assert.equal(!d.accepted && d.reason, 'stale');
  });
});

describe('distance accumulation', () => {
  it('sums moves and ignores jitter and bad fixes', () => {
    let s = createSession('id', 1, T0);
    s = applyFixes(
      s,
      [
        fix(1, 0),
        fix(11, 0.0005), // ~55.6 m
        fix(12, 0.0005 + 0.000005), // jitter
        fix(13, 0.001, 60), // bad accuracy
        fix(21, 0.001), // ~55.6 m more
      ],
      T0 + 22_000,
    );
    assert.ok(Math.abs(s.distance - 111.2) < 1, `distance ${s.distance}`);
  });

  it('accumulates slow movement against a fixed anchor', () => {
    let s = createSession('id', 1, T0);
    const fixes = [fix(1, 0)];
    for (let i = 1; i <= 10; i += 1) fixes.push(fix(1 + i * 4, i * 0.00002)); // ~2.2 m each
    s = applyFixes(s, fixes, T0 + 60_000);
    assert.ok(s.distance > 15, `distance ${s.distance}`);
  });

  it('computes a current pace from recent samples', () => {
    let s = createSession('id', 1, T0);
    s = applyFixes(s, [fix(1, 0), fix(11, 0.0005), fix(21, 0.001)], T0 + 22_000);
    const pace = currentPaceSecPerKm(s, T0 + 22_000);
    assert.ok(pace != null && Math.abs(pace - 180) < 3, `pace ${pace}`); // 3:00 /km
  });
});

describe('pause and active time', () => {
  it('excludes paused time and drops fixes while paused', () => {
    let s = createSession('id', 1, T0);
    s = applyFixes(s, [fix(1, 0), fix(11, 0.0005)], T0 + 12_000);
    s = pauseSession(s, T0 + 20_000);
    assert.equal(getActiveSeconds(s, T0 + 600_000), 20);

    const distBefore = s.distance;
    s = applyFixes(s, [fix(60, 0.01)], T0 + 61_000);
    assert.equal(s.distance, distBefore);

    s = resumeSession(s, T0 + 100_000);
    assert.equal(getActiveSeconds(s, T0 + 130_000), 50);
  });

  it('starts a new anchor after resume (no distance for the gap) and drops stale fixes', () => {
    let s = createSession('id', 1, T0);
    s = applyFixes(s, [fix(1, 0), fix(11, 0.0005)], T0 + 12_000);
    const dist = s.distance;
    s = pauseSession(s, T0 + 20_000);
    s = resumeSession(s, T0 + 100_000);
    // A fix from the paused period delivered late is ignored.
    s = applyFixes(s, [fix(50, 0.02)], T0 + 101_000);
    assert.equal(s.distance, dist);
    // The first fix after resume only anchors; the next one counts.
    s = applyFixes(s, [fix(102, 0.05)], T0 + 103_000);
    assert.equal(s.distance, dist);
    s = applyFixes(s, [fix(112, 0.0505)], T0 + 113_000);
    assert.ok(s.distance > dist + 50);
  });

  it('recovers a stale running session as paused at its last update', () => {
    const s = createSession('id', 1, T0);
    const recovered = recoverSession({ ...s, updatedAt: T0 + 30_000 }, T0 + 10 * 60_000);
    assert.equal(recovered.status, 'paused');
    assert.equal(getActiveSeconds(recovered, T0 + 3_600_000), 30);
    const fresh = recoverSession({ ...s, updatedAt: T0 + 30_000 }, T0 + 60_000);
    assert.equal(fresh.status, 'running');
  });

  it('produces a submit-ready summary with duration <= wall time', () => {
    let s = createSession('id', 7, T0);
    s = applyFixes(s, [fix(1, 0), fix(11, 0.0005)], T0 + 12_000);
    s = pauseSession(s, T0 + 30_000);
    s = resumeSession(s, T0 + 60_000);
    const sum = finishSession(s, T0 + 90_000);
    assert.equal(sum.duration, 60);
    assert.equal(sum.endedAt - sum.startedAt, 90_000);
    assert.equal(sum.pathId, 7);
  });
});

describe('computeVirtualProgress', () => {
  const path = { completed_distance: 10_000, total_distance: 100_000 };

  it('adds the run to completed distance', () => {
    const p = computeVirtualProgress(path, 5_000);
    assert.equal(p.completedAfter, 15_000);
    assert.equal(p.fractionAfter, 0.15);
    assert.equal(p.runFraction, 0.05);
    assert.equal(p.completesRoute, false);
  });

  it('clips at the total and flags completion', () => {
    const p = computeVirtualProgress(path, 120_000);
    assert.equal(p.gainedMeters, 90_000);
    assert.equal(p.fractionAfter, 1);
    assert.equal(p.completesRoute, true);
  });

  it('is safe for bad input', () => {
    const p = computeVirtualProgress({ completed_distance: 0, total_distance: 0 }, Number.NaN);
    assert.equal(p.fractionAfter, 0);
    assert.equal(p.completesRoute, false);
  });
});

describe('getSignalLevel', () => {
  it('maps accuracy to levels', () => {
    assert.equal(getSignalLevel(null), 'searching');
    assert.equal(getSignalLevel(5), 'excellent');
    assert.equal(getSignalLevel(15), 'good');
    assert.equal(getSignalLevel(40), 'weak');
  });
});

// Deterministic pseudo-random noise in [-1, 1].
function rng(seed: number) {
  let x = seed;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return (x / 4294967296) * 2 - 1;
  };
}
const M_PER_DEG = 111_195;
const noisyFix = (secs: number, northM: number, noiseM: number, acc: number, rand: () => number): GpsFix => ({
  latitude: 40 + (northM + rand() * noiseM) / M_PER_DEG,
  longitude: 29 + (rand() * noiseM) / (M_PER_DEG * Math.cos((40 * Math.PI) / 180)),
  accuracy: acc,
  timestamp: T0 + secs * 1000,
});

describe('indoor (poor accuracy) behavior', () => {
  it('accepts 30-45 m accuracy fixes that move clearly', () => {
    assert.equal(evaluateFix(fix(0, 0, 40), fix(10, 0.0005, 35)).accepted, true); // ~55 m in 10 s
    assert.equal(evaluateFix(null, fix(0, 0, 45)).accepted, true);
    assert.equal(evaluateFix(null, fix(0, 0, 55)).accepted, false);
  });

  it('treats movement below the accuracy radius as jitter', () => {
    const d = evaluateFix(fix(0, 0, 40), fix(10, 0.0001, 40)); // ~11 m < 40 m
    assert.equal(!d.accepted && d.reason, 'jitter');
  });

  it('accumulates a real slow walk (1 m/s) with 30-45 m accuracy', () => {
    const rand = rng(7);
    let s = createSession('id', 1, T0);
    const fixes: GpsFix[] = [];
    for (let t = 1; t <= 300; t += 2) fixes.push(noisyFix(t, t * 1.0, 8, 30 + Math.abs(rand()) * 15, rand));
    s = applyFixes(s, fixes, T0 + 301_000);
    assert.ok(s.distance > 150, `distance ${s.distance}`);
  });

  it('adds up very little when standing still with scatter', () => {
    const rand = rng(11);
    let s = createSession('id', 1, T0);
    const fixes: GpsFix[] = [];
    for (let t = 1; t <= 300; t += 2) fixes.push(noisyFix(t, 0, 20, 30 + Math.abs(rand()) * 15, rand));
    s = applyFixes(s, fixes, T0 + 301_000);
    assert.ok(s.distance < 60, `distance ${s.distance}`);
  });
});

describe('fix sources and stats', () => {
  it('ignores duplicate fixes from two sources and counts rejections', () => {
    let s = createSession('id', 1, T0);
    s = applyFixes(s, [fix(1, 0), fix(11, 0.0005)], T0 + 12_000, 'task');
    s = applyFixes(s, [fix(11, 0.0005), fix(12, 0.0005, 80)], T0 + 13_000, 'watch');
    assert.equal(s.stats?.received, 3);
    assert.equal(s.stats?.accepted, 2);
    assert.equal(s.stats?.rejected.accuracy, 1);
    assert.equal(s.stats?.lastSource, 'watch');
  });

  it('counts fixes received while paused', () => {
    let s = pauseSession(createSession('id', 1, T0), T0 + 1000);
    s = applyFixes(s, [fix(5, 0)], T0 + 6000);
    assert.equal(s.stats?.rejected.paused, 1);
    assert.equal(s.distance, 0);
  });

  it('tolerates a small clock difference at segment start', () => {
    let s = createSession('id', 1, T0);
    s = applyFixes(s, [fix(-3, 0)], T0 + 1000); // 3 s older than the start
    assert.equal(s.stats?.accepted, 1);
  });
});

describe('pace display rules', () => {
  it('hides average pace for short distance or time and absurd values', () => {
    assert.equal(averagePaceSecPerKm(10, 100), null);
    assert.equal(averagePaceSecPerKm(100, 10), null);
    assert.equal(averagePaceSecPerKm(60, 600), null); // 166 min/km
    const p = averagePaceSecPerKm(1000, 360);
    assert.equal(p, 360);
  });

  it('has no current pace without recent accepted fixes or when too slow', () => {
    let s = createSession('id', 1, T0);
    s = applyFixes(s, [fix(1, 0), fix(11, 0.0005)], T0 + 12_000);
    assert.equal(currentPaceSecPerKm(s, T0 + 12_000 + 60_000), null);
    let slow = createSession('id', 1, T0);
    slow = applyFixes(slow, [fix(1, 0), fix(21, 0.00004)], T0 + 22_000); // ~4.4 m in 20 s
    assert.equal(currentPaceSecPerKm(slow, T0 + 22_000), null);
  });
});
