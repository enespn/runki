import assert from 'node:assert/strict';
import { before, describe, it } from 'node:test';

import type { AuthTokens } from '@/types';

// client.ts reads the React Native global `__DEV__` through config.ts.
(globalThis as { __DEV__?: boolean }).__DEV__ = false;

let ApiError: typeof import('@/services/api/client').ApiError;
let createSessionManager: typeof import('./sessionManager').createSessionManager;

before(async () => {
  ({ ApiError } = await import('@/services/api/client'));
  ({ createSessionManager } = await import('./sessionManager'));
});

function memoryStorage(initial: string | null) {
  let value = initial;
  return {
    get: async () => value,
    set: async (t: string) => {
      value = t;
    },
    clear: async () => {
      value = null;
    },
    peek: () => value,
  };
}

const tokens = (n: number): AuthTokens => ({
  access_token: `access-${n}`,
  refresh_token: `refresh-${n}`,
  expires_in: 900,
});

describe('session manager', () => {
  it('shares one refresh between concurrent callers and stores the rotated token', async () => {
    const storage = memoryStorage('refresh-0');
    let calls = 0;
    const manager = createSessionManager({
      storage,
      refresh: async () => {
        calls += 1;
        await new Promise((r) => setTimeout(r, 10));
        return tokens(calls);
      },
    });

    const results = await Promise.all([
      manager.getAccessToken(),
      manager.getAccessToken(),
      manager.refreshAccessToken(null),
    ]);

    assert.equal(calls, 1);
    assert.deepEqual(results, ['access-1', 'access-1', 'access-1']);
    assert.equal(storage.peek(), 'refresh-1');
  });

  it('does not refresh again when another request already replaced the stale token', async () => {
    const storage = memoryStorage('refresh-0');
    let calls = 0;
    const manager = createSessionManager({
      storage,
      refresh: async () => tokens(++calls),
    });
    const first = await manager.getAccessToken();
    const again = await manager.refreshAccessToken('access-old');
    assert.equal(again, first);
    assert.equal(calls, 1);
  });

  it('ends the session when the server rejects the refresh token', async () => {
    const storage = memoryStorage('refresh-0');
    const manager = createSessionManager({
      storage,
      refresh: async () => {
        throw new ApiError('invalid', 401);
      },
    });
    let expired = 0;
    manager.subscribeExpired(() => {
      expired += 1;
    });

    assert.equal(await manager.getAccessToken(), null);
    assert.equal(expired, 1);
    assert.equal(storage.peek(), null);
  });

  it('keeps the session on network errors', async () => {
    const storage = memoryStorage('refresh-0');
    const manager = createSessionManager({
      storage,
      refresh: async () => {
        throw new ApiError('Could not reach the server.', 0);
      },
    });
    let expired = 0;
    manager.subscribeExpired(() => {
      expired += 1;
    });

    await assert.rejects(manager.getAccessToken());
    assert.equal(expired, 0);
    assert.equal(storage.peek(), 'refresh-0');
  });

  it('returns null without calling the server when signed out', async () => {
    let calls = 0;
    const manager = createSessionManager({
      storage: memoryStorage(null),
      refresh: async () => tokens(++calls),
    });
    assert.equal(await manager.getAccessToken(), null);
    assert.equal(calls, 0);
  });
});
