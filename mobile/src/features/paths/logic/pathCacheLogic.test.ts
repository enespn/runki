import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { Path } from '@/types';

import {
  decideFallback,
  findCachedPath,
  parseCache,
  removeCachedPath,
  upsertCachedPath,
} from './pathCacheLogic';

const p = (id: number, name = `r${id}`) => ({ id, name }) as unknown as Path;

describe('decideFallback', () => {
  it('uses the cache on network errors and timeouts (status 0)', () => {
    assert.equal(decideFallback({ status: 0 }), 'use-cache');
  });
  it('drops the cache entry on a real 404', () => {
    assert.equal(decideFallback({ status: 404 }), 'drop-cache');
  });
  it('fails on other errors and non-API errors', () => {
    assert.equal(decideFallback({ status: 401 }), 'fail');
    assert.equal(decideFallback({ status: 500 }), 'fail');
    assert.equal(decideFallback(new Error('x')), 'fail');
    assert.equal(decideFallback(null), 'fail');
  });
});

describe('cache operations', () => {
  it('upserts by id and appends new ones', () => {
    const next = upsertCachedPath([p(1), p(2)], p(2, 'renamed'));
    assert.equal(next.length, 2);
    assert.equal(findCachedPath(next, 2)?.name, 'renamed');
    assert.equal(upsertCachedPath(next, p(3)).length, 3);
  });
  it('removes by id', () => {
    assert.deepEqual(removeCachedPath([p(1), p(2)], 1).map((x) => x.id), [2]);
  });
  it('returns null for a missing id', () => {
    assert.equal(findCachedPath([p(1)], 9), null);
  });
});

describe('parseCache', () => {
  it('handles empty, malformed and wrong-shape input', () => {
    assert.deepEqual(parseCache(null), []);
    assert.deepEqual(parseCache('{oops'), []);
    assert.deepEqual(parseCache('{"a":1}'), []);
    assert.deepEqual(parseCache('[1,null,{"id":3}]').map((x) => x.id), [3]);
  });
});
