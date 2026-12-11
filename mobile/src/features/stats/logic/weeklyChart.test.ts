import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildChartBars } from './weeklyChart';

const w = (week_start: string, distance: number) => ({ week_start, distance, runs: distance > 0 ? 1 : 0 });

describe('buildChartBars', () => {
  it('scales bars to the busiest week and flags the latest', () => {
    const bars = buildChartBars([w('a', 5000), w('b', 10000), w('c', 0)], 100);
    assert.deepEqual(bars.map((b) => b.height), [50, 100, 4]);
    assert.deepEqual(bars.map((b) => b.isLatest), [false, false, true]);
  });

  it('handles an all-empty or empty series', () => {
    assert.deepEqual(buildChartBars([w('a', 0)], 100).map((b) => b.height), [4]);
    assert.deepEqual(buildChartBars([], 100), []);
  });
});
