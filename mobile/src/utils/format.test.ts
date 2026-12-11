import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatDurationCompact, formatPaceLabel, formatWeekLabel } from './format';

describe('stats formatters', () => {
  it('formats pace labels', () => {
    assert.equal(formatPaceLabel(330), '5:30 /km');
    assert.equal(formatPaceLabel(null), '-');
    assert.equal(formatPaceLabel(0), '-');
  });

  it('formats compact durations', () => {
    assert.equal(formatDurationCompact(45), '45s');
    assert.equal(formatDurationCompact(125), '2m');
    assert.equal(formatDurationCompact(3720), '1h 2m');
  });

  it('formats week labels without time zone shifts', () => {
    assert.equal(formatWeekLabel('2026-11-09'), 'Nov 9');
    assert.equal(formatWeekLabel('2026-01-05'), 'Jan 5');
    assert.equal(formatWeekLabel('bad'), '');
  });
});
