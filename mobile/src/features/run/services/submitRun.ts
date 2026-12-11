import { ApiError, type RunsApi } from '@/services/api';
import type { CreateRunResult } from '@/types';

import {
  listPendingRuns,
  markPendingAttempt,
  removePendingRun,
  type PendingRun,
} from '../storage/pendingRuns';

export type SubmitOutcome =
  | { kind: 'submitted'; result: CreateRunResult }
  /** Network/server problem: the run stays queued and will be retried. */
  | { kind: 'queued'; message: string }
  /** The server will never accept this run (invalid, route completed, not found). */
  | { kind: 'rejected'; message: string };

const PERMANENT_STATUSES = new Set([400, 404, 409, 422]);

/** Sends one queued run. Safe to repeat: the server de-duplicates by client_id. */
export async function submitPendingRun(runsApi: RunsApi, pending: PendingRun): Promise<SubmitOutcome> {
  try {
    const result = await runsApi.create(pending.pathId, pending.input);
    await removePendingRun(pending.input.client_id);
    return { kind: 'submitted', result };
  } catch (err) {
    if (err instanceof ApiError && PERMANENT_STATUSES.has(err.status)) {
      await removePendingRun(pending.input.client_id);
      const message =
        err.code === 'RUN_OVERLAP' ? 'This run overlaps with another run you already saved, so it was not counted.' : err.message;
      return { kind: 'rejected', message };
    }
    await markPendingAttempt(pending.input.client_id);
    return {
      kind: 'queued',
      message: err instanceof Error ? err.message : 'Could not reach the server.',
    };
  }
}

let syncing: Promise<number> | null = null;

/** Retries every queued run once. Returns how many were accepted. Concurrent calls share one pass. */
export function syncPendingRuns(runsApi: RunsApi): Promise<number> {
  if (syncing) return syncing;
  syncing = (async () => {
    let accepted = 0;
    for (const pending of await listPendingRuns()) {
      const outcome = await submitPendingRun(runsApi, pending);
      if (outcome.kind === 'submitted') accepted += 1;
      // Stop early on connectivity problems; the rest would fail too.
      if (outcome.kind === 'queued') break;
    }
    return accepted;
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}
