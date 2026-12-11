import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { persistThenClear } from './persistRun';
import type { RunSummary } from './types';

const summary = (distance: number): RunSummary => ({
  clientId: 'c1',
  pathId: 1,
  distance,
  duration: 100,
  startedAt: 0,
  endedAt: 100_000,
});

describe('persistThenClear', () => {
  it('enqueues before clearing the session', async () => {
    const calls: string[] = [];
    await persistThenClear(summary(500), {
      enqueue: async () => void calls.push('enqueue'),
      clearSession: async () => void calls.push('clear'),
    });
    assert.deepEqual(calls, ['enqueue', 'clear']);
  });

  it('keeps the session when enqueue fails', async () => {
    const calls: string[] = [];
    await assert.rejects(
      persistThenClear(summary(500), {
        enqueue: async () => {
          throw new Error('disk full');
        },
        clearSession: async () => void calls.push('clear'),
      }),
    );
    assert.deepEqual(calls, []);
  });

  it('skips enqueue for too-short runs but still clears', async () => {
    const calls: string[] = [];
    await persistThenClear(summary(10), {
      enqueue: async () => void calls.push('enqueue'),
      clearSession: async () => void calls.push('clear'),
    });
    assert.deepEqual(calls, ['clear']);
  });
});
