import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert } from 'react-native';

import { useApi } from '@/hooks/useApi';
import type { Path } from '@/types';
import { generateUuidV4 } from '@/utils/uuid';

import { COUNTDOWN_SECONDS, HEARTBEAT_MS } from '../constants';
import { isSavableRun, persistThenClear } from '../logic/persistRun';
import {
  createSession,
  finishSession,
  pauseSession,
  recoverSession,
  resumeSession,
} from '../logic/runSession';
import type { RunSession, RunSummary } from '../logic/types';
import { isTracking, startTracking, stopTracking } from '../services/locationTracker';
import { submitPendingRun } from '../services/submitRun';
import { loadSession, mutateSession, subscribeSession } from '../state/runSessionStore';
import { enqueuePendingRun } from '../storage/pendingRuns';
import { useRunFixFeed } from './useRunFixFeed';

export type RunPhase = 'loading' | 'ready' | 'countdown' | 'active' | 'summary';

export type SubmitState =
  | { status: 'tooShort' }
  | { status: 'submitting' }
  | { status: 'submitted'; pathAfter: Path }
  | { status: 'queued'; message: string }
  | { status: 'rejected'; message: string };

/** Drives the whole run lifecycle: ready, countdown, active (running/paused), summary + submit. */
export function useRunFlow(pathId: number) {
  const api = useApi();
  const [phase, setPhase] = useState<RunPhase>('loading');
  const [session, setSession] = useState<RunSession | null>(null);
  const [restorable, setRestorable] = useState<RunSession | null>(null);
  const [countdown, setCountdown] = useState(COUNTDOWN_SECONDS);
  const [now, setNow] = useState(() => Date.now());
  const [summary, setSummary] = useState<RunSummary | null>(null);
  const [submit, setSubmit] = useState<SubmitState | null>(null);
  const phaseRef = useRef<RunPhase>('loading');
  phaseRef.current = phase;

  // Foreground GPS feed next to the background task (fixes are de-duplicated by timestamp).
  useRunFixFeed(phase === 'active' && session?.status === 'running');

  // Initial load: attach to a run that is already going, or offer to restore an interrupted one.
  useEffect(() => {
    let active = true;
    void (async () => {
      const stored = await loadSession();
      if (!active) return;
      if (!stored) {
        setPhase('ready');
        return;
      }
      const recovered = recoverSession(stored, Date.now());
      if (recovered !== stored) await mutateSession(() => recovered);
      if (!active) return;
      if (recovered.pathId === pathId && recovered.status === 'running' && (await isTracking())) {
        setSession(recovered);
        setPhase('active');
        return;
      }
      setRestorable(recovered);
      setPhase('ready');
    })();
    return () => {
      active = false;
    };
  }, [pathId]);

  useEffect(
    () =>
      subscribeSession((next) => {
        if (phaseRef.current === 'active') setSession(next);
      }),
    [],
  );

  // Display ticker (timestamp based) plus a heartbeat so the persisted session stays fresh.
  useEffect(() => {
    if (phase !== 'active') return undefined;
    let ticks = 0;
    const tick = setInterval(() => {
      setNow(Date.now());
      // The background task may run in another JS context, where in-memory listeners are not
      // triggered: re-read the persisted session every 2 s so the UI always catches up.
      ticks += 1;
      if (ticks % 2 === 0) {
        void loadSession().then((stored) => {
          if (stored && phaseRef.current === 'active') {
            // Only ever move forward: a read that finished before a newer in-process update must not
            // overwrite it with an older snapshot.
            setSession((prev) => (prev && prev.updatedAt >= stored.updatedAt ? prev : stored));
          }
        });
      }
    }, 1000);
    const beat = setInterval(() => {
      void mutateSession((s) => (s && s.status === 'running' ? { ...s, updatedAt: Date.now() } : s));
    }, HEARTBEAT_MS);
    return () => {
      clearInterval(tick);
      clearInterval(beat);
    };
  }, [phase]);

  const begin = useCallback(async () => {
    const created = createSession(generateUuidV4(), pathId, Date.now());
    try {
      await mutateSession(() => created);
      await startTracking();
      setSession(created);
      setNow(Date.now());
      setPhase('active');
    } catch (err) {
      await mutateSession(() => null);
      setPhase('ready');
      Alert.alert('Could not start tracking', err instanceof Error ? err.message : 'Please try again.');
    }
  }, [pathId]);

  // Countdown 3-2-1 with haptics.
  useEffect(() => {
    if (phase !== 'countdown') return undefined;
    if (countdown <= 0) {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      void begin();
      return undefined;
    }
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const timer = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [phase, countdown, begin]);

  const start = useCallback(() => {
    setCountdown(COUNTDOWN_SECONDS);
    setPhase('countdown');
  }, []);

  const cancelCountdown = useCallback(() => setPhase('ready'), []);

  const pause = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const next = await mutateSession((s) => (s ? pauseSession(s, Date.now()) : s));
    setSession(next);
    await stopTracking().catch(() => undefined);
  }, []);

  const resume = useCallback(async () => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    try {
      await startTracking();
      const next = await mutateSession((s) => (s ? resumeSession(s, Date.now()) : s));
      setSession(next);
      setNow(Date.now());
    } catch (err) {
      Alert.alert('Could not resume tracking', err instanceof Error ? err.message : 'Please try again.');
    }
  }, []);

  const enqueueSummary = useCallback(
    (result: RunSummary) =>
      enqueuePendingRun(result.pathId, {
        distance: result.distance,
        duration: result.duration,
        started_at: new Date(result.startedAt).toISOString(),
        ended_at: new Date(result.endedAt).toISOString(),
        client_id: result.clientId,
      }),
    [],
  );

  const submitSummary = useCallback(
    async (result: RunSummary) => {
      if (!isSavableRun(result)) {
        setSubmit({ status: 'tooShort' });
        return;
      }
      setSubmit({ status: 'submitting' });
      // The run was queued before the session was cleared (see persistRun); this is idempotent.
      const queue = await enqueueSummary(result);
      const pending = queue.find((r) => r.input.client_id === result.clientId);
      if (!pending) return;
      const outcome = await submitPendingRun(api.runs, pending);
      if (outcome.kind === 'submitted') {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSubmit({ status: 'submitted', pathAfter: outcome.result.path });
      } else {
        setSubmit({ status: outcome.kind, message: outcome.message });
      }
    },
    [api, enqueueSummary],
  );

  const finish = useCallback(async () => {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const current = await mutateSession((s) => s);
    await stopTracking().catch(() => undefined);
    if (!current) {
      await mutateSession(() => null);
      setPhase('ready');
      return;
    }
    const result = finishSession(current, Date.now());
    await persistThenClear(result, {
      enqueue: async (r) => void (await enqueueSummary(r)),
      clearSession: async () => void (await mutateSession(() => null)),
    });
    setSummary(result);
    setSession(null);
    setPhase('summary');
    await submitSummary(result);
  }, [submitSummary, enqueueSummary]);

  const retrySubmit = useCallback(() => {
    if (summary) void submitSummary(summary);
  }, [summary, submitSummary]);

  const continueRestorable = useCallback(async () => {
    if (!restorable) return;
    try {
      await startTracking();
      setSession(restorable);
      setNow(Date.now());
      setRestorable(null);
      setPhase('active');
    } catch (err) {
      Alert.alert('Could not resume tracking', err instanceof Error ? err.message : 'Please try again.');
    }
  }, [restorable]);

  const finishRestorable = useCallback(async () => {
    if (!restorable) return;
    await stopTracking().catch(() => undefined);
    const result = finishSession(restorable, restorable.updatedAt);
    await persistThenClear(result, {
      enqueue: async (r) => void (await enqueueSummary(r)),
      clearSession: async () => void (await mutateSession(() => null)),
    });
    setRestorable(null);
    setSummary(result);
    setPhase('summary');
    await submitSummary(result);
  }, [restorable, submitSummary, enqueueSummary]);

  const discardRestorable = useCallback(async () => {
    await stopTracking().catch(() => undefined);
    await mutateSession(() => null);
    setRestorable(null);
  }, []);

  return {
    phase,
    session,
    now,
    countdown,
    restorable,
    summary,
    submit,
    start,
    cancelCountdown,
    pause,
    resume,
    finish,
    retrySubmit,
    continueRestorable,
    finishRestorable,
    discardRestorable,
  };
}
