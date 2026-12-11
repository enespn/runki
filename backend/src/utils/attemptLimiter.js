// In-memory failed-attempt counter keyed by an arbitrary string (e.g. the login e-mail), independent of the
// IP rate limiter. Fixed window starting at the first failure; bounded memory (oldest keys evicted).
// Per-process state: with several API instances each keeps its own counters.
exports.createAttemptLimiter = ({ max, windowMs, maxKeys = 10000, now = () => Date.now() }) => {
  const entries = new Map(); // key -> { count, resetAt }

  const live = (key) => {
    const e = entries.get(key);
    if (e && e.resetAt <= now()) {
      entries.delete(key);
      return undefined;
    }
    return e;
  };

  return {
    isBlocked: (key) => (live(key)?.count || 0) >= max,
    fail: (key) => {
      const e = live(key);
      if (e) {
        e.count += 1;
        return;
      }
      entries.set(key, { count: 1, resetAt: now() + windowMs });
      while (entries.size > maxKeys) entries.delete(entries.keys().next().value);
    },
    reset: (key) => entries.delete(key),
    clear: () => entries.clear(),
  };
};
