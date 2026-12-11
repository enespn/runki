// Fire-and-forget tasks (e-mail delivery, post-response DB work) so response time does not depend on them.
// Errors are logged, never thrown. idle() lets tests wait for everything started so far.
const pending = new Set();

exports.run = (label, fn) => {
  const p = Promise.resolve()
    .then(fn)
    .catch((err) => console.error(`Background task failed (${label}):`, err.message))
    .finally(() => pending.delete(p));
  pending.add(p);
};

exports.idle = async () => {
  while (pending.size) await Promise.all([...pending]);
};
