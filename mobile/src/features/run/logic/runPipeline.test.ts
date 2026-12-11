import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { haversineMeters } from '@/utils/geo';

import { createSessionStore, type SessionStorage } from '../state/createSessionStore';
import { getGpsHealth } from './gpsSignal';
import { ingestFixes } from './ingestFixes';
import { createSession, pauseSession, resumeSession } from './runSession';
import { createSimulator } from './simulation';
import type { GpsFix, RunSession } from './types';

const T0 = 1_700_000_000_000;
const fix = (secs: number, latDeg: number, accuracy: number | null = 5): GpsFix => ({
  latitude: 40 + latDeg,
  longitude: 29,
  accuracy,
  timestamp: T0 + secs * 1000,
});

function memoryStore(initial: RunSession | null) {
  let data: string | null = initial ? JSON.stringify(initial) : null;
  const storage: SessionStorage = {
    // A tiny delay makes interleaving bugs visible, like real AsyncStorage.
    read: async () => {
      await new Promise((r) => setTimeout(r, 1));
      return data ? (JSON.parse(data) as RunSession) : null;
    },
    write: async (s) => {
      await new Promise((r) => setTimeout(r, 1));
      data = s ? JSON.stringify(s) : null;
    },
  };
  return createSessionStore(storage);
}

describe('fix pipeline (store + filter + session)', () => {
  it('handles interleaved task and watch fixes arriving out of order', async () => {
    const store = memoryStore(createSession('id', 1, T0));
    const now = () => T0 + 60_000;
    // ~11 m per 0.0001 deg lat, one fix per 5 s.
    const f = (i: number) => fix(i * 5, i * 0.0001);
    await Promise.all([
      ingestFixes(store, [f(0)], 'watch', false, now),
      ingestFixes(store, [f(0), f(1)], 'task', false, now), // f(0) duplicates
      ingestFixes(store, [f(2)], 'watch', false, now),
      ingestFixes(store, [f(1)], 'watch', false, now), // late + older than f(2): duplicate
      ingestFixes(store, [f(3), f(4)], 'task', false, now),
      ingestFixes(store, [f(4)], 'watch', false, now), // duplicate
    ]);
    const s = (await store.load())!;
    assert.ok(Math.abs(s.distance - 4 * 11.1) < 1, `distance ${s.distance}`);
    assert.equal(s.stats?.accepted, 5);
    assert.equal(s.stats?.duplicates, 3);
    assert.equal(s.stats?.bySource.task, 4);
    assert.equal(s.stats?.bySource.watch, 4);
    assert.equal(s.stats?.rejected.stale, 0);
  });

  it('does not lose fixes to a concurrent pause/resume (single writer)', async () => {
    const store = memoryStore(createSession('id', 1, T0));
    const now = () => T0 + 60_000;
    await ingestFixes(store, [fix(1, 0)], 'task', false, now);
    await Promise.all([
      ingestFixes(store, [fix(6, 0.0001)], 'watch', false, now),
      store.mutate((s) => (s ? pauseSession(s, T0 + 7000) : s)),
      store.mutate((s) => (s ? resumeSession(s, T0 + 8000) : s)),
      ingestFixes(store, [fix(10, 0.0002), fix(15, 0.0003)], 'task', false, now),
    ]);
    const s = (await store.load())!;
    assert.equal(s.status, 'running');
    // Anchor is reset by the pause, so the gap is not counted but later movement is.
    assert.ok(s.distance > 10, `distance ${s.distance}`);
  });

  it('survives a GPS clock far ahead of the device clock', async () => {
    const store = memoryStore(createSession('id', 1, T0));
    const hour = 3_600_000;
    const ahead = (secs: number, lat: number): GpsFix => ({ ...fix(secs, lat), timestamp: T0 + hour + secs * 1000 });
    await ingestFixes(store, [ahead(1, 0)], 'task', false, () => T0 + 1000);
    await ingestFixes(store, [ahead(6, 0.0001)], 'watch', false, () => T0 + 6000);
    await ingestFixes(store, [ahead(11, 0.0002)], 'watch', false, () => T0 + 11_000);
    const s = (await store.load())!;
    assert.ok(s.distance > 20, `distance ${s.distance}`);
  });

  it('simulated movement runs through the same pipeline and mutes real sources', async () => {
    const store = memoryStore(createSession('id', 1, T0));
    const origin = { latitude: 41, longitude: 29 };
    const sim = createSimulator(origin);
    let t = T0 + 1000;
    for (let i = 0; i < 31; i += 1) {
      await ingestFixes(store, [sim.next(t)], 'sim', true, () => t);
      // a real fix arriving meanwhile must be ignored
      await ingestFixes(store, [{ ...fix(0, 0), timestamp: t + 500 }], 'watch', true, () => t);
      t += 1000;
    }
    const s = (await store.load())!;
    assert.ok(Math.abs(s.distance - 90) < 4.5, `distance ${s.distance}`);
    assert.equal(s.stats?.bySource.watch, 0);
    assert.equal(s.stats?.bySource.sim, 31);
    const end = s.anchor!;
    assert.ok(Math.abs(haversineMeters(origin, end) - 90) < 1);
  });

  it('ignores sim fixes while the simulation is off', async () => {
    const store = memoryStore(createSession('id', 1, T0));
    await ingestFixes(store, [fix(1, 0)], 'sim', false, () => T0 + 2000);
    const s = (await store.load())!;
    assert.equal(s.stats?.received, 0);
  });
});

describe('getGpsHealth', () => {
  const base = { accuracy: 5, lastReceivedAt: T0, lastMovedAt: T0, mocked: false, since: T0 - 60_000 };

  it('is ok with fresh, moving fixes', () => {
    assert.equal(getGpsHealth(base, T0 + 3000, true).state, 'ok');
  });

  it('flags a feed with no recent fix even if the last accuracy was excellent', () => {
    const h = getGpsHealth(base, T0 + 30_000, true);
    assert.equal(h.state, 'noFix');
    assert.equal(h.level, 'searching');
  });

  it('flags a fresh feed whose position does not change', () => {
    const h = getGpsHealth({ ...base, lastReceivedAt: T0 + 29_000 }, T0 + 30_000, true);
    assert.equal(h.state, 'static');
    assert.match(h.hint ?? '', /Indoors/);
  });

  it('flags mock locations and stays quiet while paused or just started', () => {
    assert.equal(getGpsHealth({ ...base, mocked: true }, T0 + 1000, true).state, 'mocked');
    assert.equal(getGpsHealth(base, T0 + 99_000, false).state, 'ok');
    const fresh = { accuracy: null, lastReceivedAt: null, lastMovedAt: null, mocked: null, since: T0 };
    assert.equal(getGpsHealth(fresh, T0 + 3000, true).state, 'ok');
  });
});
