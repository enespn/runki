import { haversineMeters } from '@/utils/geo';

import {
  AVG_PACE_MIN_DISTANCE_M,
  AVG_PACE_MIN_SECONDS,
  GPS_FUTURE_TOLERANCE_MS,
  GPS_POSITION_CHANGE_M,
  GPS_STALE_TOLERANCE_MS,
  PACE_MAX_SEC_PER_KM,
  PACE_TRAIL_MAX,
  PACE_WINDOW_MS,
  STALE_SESSION_MS,
} from '../constants';
import { evaluateFix } from './gpsFilter';
import type { FixSource, GpsFix, RunSession, RunStats, RunSummary } from './types';

export function emptyStats(): RunStats {
  return {
    received: 0,
    accepted: 0,
    rejected: { accuracy: 0, stale: 0, jump: 0, jitter: 0, paused: 0 },
    duplicates: 0,
    bySource: { task: 0, watch: 0, sim: 0 },
    lastPosition: null,
    lastMovedAt: null,
    lastMocked: null,
    lastSource: null,
    lastFixTimestamp: null,
    lastReceivedAt: null,
  };
}

/** Fills fields missing in stats persisted by older builds. */
export function normalizeStats(stats: Partial<RunStats> | undefined): RunStats {
  const base = emptyStats();
  if (!stats) return base;
  return {
    ...base,
    ...stats,
    rejected: { ...base.rejected, ...stats.rejected },
    bySource: { ...base.bySource, ...stats.bySource },
  };
}

export function createSession(clientId: string, pathId: number, now: number): RunSession {
  return {
    clientId,
    pathId,
    status: 'running',
    startedAt: now,
    activeMs: 0,
    segmentStartedAt: now,
    distance: 0,
    anchor: null,
    jumpStreak: 0,
    lastAccuracy: null,
    trail: [],
    stats: emptyStats(),
    updatedAt: now,
  };
}

/**
 * Feeds GPS fixes into the session. Fixes come from two sources (background task and foreground
 * watcher); a fix that is not newer than the newest one already seen is a duplicate and ignored.
 * While paused fixes are only counted, and fixes older than the current running segment (e.g.
 * delivered late after a resume) are dropped.
 */
export function applyFixes(
  session: RunSession,
  fixes: readonly GpsFix[],
  now: number,
  source: FixSource = 'task',
): RunSession {
  let next: RunSession = { ...session, updatedAt: now, stats: normalizeStats(session.stats) };

  // A GPS clock running ahead of the device clock would make every later fix look "older" than
  // the newest one and silently drop the whole run: shift such batches back to the device clock.
  const newest = fixes.reduce((max, f) => Math.max(max, f.timestamp), 0);
  const skew = Math.max(0, newest - now - GPS_FUTURE_TOLERANCE_MS);
  const sorted = fixes
    .map((f) => (skew > 0 ? { ...f, timestamp: f.timestamp - skew } : f))
    .sort((a, b) => a.timestamp - b.timestamp);

  for (const fix of sorted) {
    const stats = next.stats ?? emptyStats();
    const counted: RunStats = { ...stats, bySource: { ...stats.bySource, [source]: stats.bySource[source] + 1 } };
    if (stats.lastFixTimestamp != null && fix.timestamp <= stats.lastFixTimestamp) {
      next = { ...next, stats: { ...counted, duplicates: counted.duplicates + 1 } };
      continue;
    }
    const moved =
      counted.lastPosition == null || haversineMeters(counted.lastPosition, fix) >= GPS_POSITION_CHANGE_M;
    const seen: RunStats = {
      ...counted,
      received: counted.received + 1,
      lastSource: source,
      lastFixTimestamp: fix.timestamp,
      lastReceivedAt: now,
      lastMocked: fix.mocked ?? counted.lastMocked,
      lastPosition: moved ? { latitude: fix.latitude, longitude: fix.longitude } : counted.lastPosition,
      lastMovedAt: moved ? now : counted.lastMovedAt,
    };
    const reject = (reason: keyof RunStats['rejected']): RunSession => ({
      ...next,
      lastAccuracy: fix.accuracy ?? next.lastAccuracy,
      stats: { ...seen, rejected: { ...seen.rejected, [reason]: seen.rejected[reason] + 1 } },
    });

    if (next.status !== 'running' || next.segmentStartedAt == null) {
      next = reject('paused');
      continue;
    }
    if (fix.timestamp < next.segmentStartedAt - GPS_STALE_TOLERANCE_MS) {
      next = reject('stale');
      continue;
    }
    const decision = evaluateFix(next.anchor, fix, next.jumpStreak);
    if (decision.accepted) {
      const distance = next.distance + decision.distance;
      // The first anchor also enters the trail so the first movement already yields a pace.
      const trail =
        decision.distance > 0 || next.anchor == null
          ? [...next.trail, { t: fix.timestamp, d: distance, r: now }].slice(-PACE_TRAIL_MAX)
          : next.trail;
      next = {
        ...next,
        distance,
        anchor: fix,
        jumpStreak: 0,
        lastAccuracy: fix.accuracy,
        trail,
        stats: { ...seen, accepted: seen.accepted + 1 },
      };
    } else {
      next = {
        ...reject(decision.reason),
        jumpStreak: decision.reason === 'jump' ? next.jumpStreak + 1 : next.jumpStreak,
      };
    }
  }
  return next;
}

/** Active milliseconds, based on timestamps only (a background-frozen timer cannot skew it). */
export function getActiveMs(session: RunSession, now: number): number {
  const running =
    session.status === 'running' && session.segmentStartedAt != null
      ? Math.max(0, now - session.segmentStartedAt)
      : 0;
  return session.activeMs + running;
}

export function getActiveSeconds(session: RunSession, now: number): number {
  return Math.floor(getActiveMs(session, now) / 1000);
}

export function pauseSession(session: RunSession, now: number): RunSession {
  if (session.status !== 'running') return session;
  return {
    ...session,
    status: 'paused',
    activeMs: getActiveMs(session, now),
    segmentStartedAt: null,
    // The first fix after a pause starts a new anchor: no distance for the gap.
    anchor: null,
    jumpStreak: 0,
    trail: [],
    updatedAt: now,
  };
}

export function resumeSession(session: RunSession, now: number): RunSession {
  if (session.status !== 'paused') return session;
  return { ...session, status: 'running', segmentStartedAt: now, updatedAt: now };
}

/**
 * Used when a stored session is loaded after an app restart: if it has been silent for too
 * long, the time since its last update is not counted and the run comes back paused.
 */
export function recoverSession(session: RunSession, now: number): RunSession {
  if (session.status === 'running' && now - session.updatedAt > STALE_SESSION_MS) {
    return pauseSession(session, session.updatedAt);
  }
  return session;
}

export function finishSession(session: RunSession, now: number): RunSummary {
  const activeSeconds = Math.floor(getActiveMs(session, now) / 1000);
  const wallSeconds = Math.floor((now - session.startedAt) / 1000);
  return {
    clientId: session.clientId,
    pathId: session.pathId,
    distance: Math.round(session.distance * 10) / 10,
    duration: Math.max(0, Math.min(activeSeconds, wallSeconds)),
    startedAt: session.startedAt,
    endedAt: now,
  };
}

/** Current pace in seconds per km over the recent window, or null when unknown. */
export function currentPaceSecPerKm(session: RunSession, now: number): number | null {
  if (session.status !== 'running') return null;
  // Freshness uses the device clock (`r`); the window itself uses the fix clock, so a skew
  // between the two cannot blank the pace.
  const latest = session.trail[session.trail.length - 1];
  if (!latest || now - (latest.r ?? latest.t) > PACE_WINDOW_MS) return null;
  const recent = session.trail.filter((s) => latest.t - s.t <= PACE_WINDOW_MS);
  if (recent.length < 2) return null;
  const first = recent[0];
  const last = recent[recent.length - 1];
  const meters = last.d - first.d;
  const seconds = (last.t - first.t) / 1000;
  if (!(meters > 0) || !(seconds > 0)) return null;
  return validPace(seconds / (meters / 1000));
}

/** Average pace in seconds per km; null until there is enough distance and time to be meaningful. */
export function averagePaceSecPerKm(distanceMeters: number, seconds: number): number | null {
  if (!(distanceMeters >= AVG_PACE_MIN_DISTANCE_M) || !(seconds >= AVG_PACE_MIN_SECONDS)) return null;
  return validPace(seconds / (distanceMeters / 1000));
}

function validPace(secPerKm: number): number | null {
  return Number.isFinite(secPerKm) && secPerKm > 0 && secPerKm <= PACE_MAX_SEC_PER_KM ? secPerKm : null;
}
