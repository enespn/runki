const test = require("node:test");
const assert = require("node:assert/strict");
const { createRunSchema, idParamSchema } = require("../../src/validators/runValidator");

const minutesAgo = (m) => new Date(Date.now() - m * 60000);
// 30 min run, 5 km => ~2.78 m/s
const valid = () => ({
  distance: 5000,
  duration: 1800,
  started_at: minutesAgo(40).toISOString(),
  ended_at: minutesAgo(10).toISOString(),
});
const msg = (r) => r.error.issues.map((i) => i.message).join("; ");

test("valid run passes and dates become Date objects", () => {
  const r = createRunSchema.safeParse(valid());
  assert.ok(r.success);
  assert.ok(r.data.started_at instanceof Date);
});

test("distance must be > 0 and <= 100000", () => {
  assert.ok(!createRunSchema.safeParse({ ...valid(), distance: 0 }).success);
  assert.ok(!createRunSchema.safeParse({ ...valid(), distance: -5 }).success);
  assert.ok(!createRunSchema.safeParse({ ...valid(), distance: 100001 }).success);
  assert.ok(!createRunSchema.safeParse({ ...valid(), distance: "5000" }).success);
});

test("duration must be > 0 and <= 86400", () => {
  assert.ok(!createRunSchema.safeParse({ ...valid(), duration: 0 }).success);
  assert.ok(!createRunSchema.safeParse({ ...valid(), duration: 86401 }).success);
});

test("started_at must be before ended_at", () => {
  const v = valid();
  const r = createRunSchema.safeParse({ ...v, started_at: v.ended_at, ended_at: v.started_at });
  assert.ok(!r.success);
  assert.match(msg(r), /after started_at/);
});

test("ended_at cannot be in the future (beyond tolerance)", () => {
  const r = createRunSchema.safeParse({
    ...valid(),
    started_at: minutesAgo(-60).toISOString(),
    ended_at: minutesAgo(-90).toISOString(),
  });
  assert.ok(!r.success);
  assert.match(msg(r), /future/);
});

test("paused run (active duration < elapsed) is accepted", () => {
  assert.ok(createRunSchema.safeParse({ ...valid(), distance: 3000, duration: 600 }).success);
});

test("active duration greater than elapsed time is rejected (10s tolerance)", () => {
  assert.ok(createRunSchema.safeParse({ ...valid(), duration: 1810 }).success);
  const r = createRunSchema.safeParse({ ...valid(), duration: 1811 });
  assert.ok(!r.success);
  assert.match(msg(r), /cannot exceed/);
});

test("client_id is optional but must be a UUID v4", () => {
  assert.ok(createRunSchema.safeParse({ ...valid(), client_id: "3f2b8c1e-5d4a-4b7e-9c10-2a6d8e4f1b37" }).success);
  assert.ok(!createRunSchema.safeParse({ ...valid(), client_id: "abc" }).success);
  assert.ok(!createRunSchema.safeParse({ ...valid(), client_id: "3f2b8c1e-5d4a-1b7e-9c10-2a6d8e4f1b37" }).success);
});

test("average speed above 7 m/s is rejected", () => {
  const r = createRunSchema.safeParse({ ...valid(), distance: 20000 });
  assert.ok(!r.success);
  assert.match(msg(r), /average speed/);
});

test("invalid date strings are rejected", () => {
  assert.ok(!createRunSchema.safeParse({ ...valid(), started_at: "yesterday" }).success);
});

test("id param: positive integers only", () => {
  assert.deepEqual(idParamSchema.parse({ id: "12" }), { id: 12 });
  for (const bad of ["0", "-1", "abc", "1.5", "99999999999"]) {
    assert.ok(!idParamSchema.safeParse({ id: bad }).success, bad);
  }
});

test("started_at more than 7 days in the past is rejected", () => {
  const v = valid();
  const old = new Date(Date.now() - 8 * 86400000);
  const r = createRunSchema.safeParse({ ...v, started_at: old.toISOString(), ended_at: new Date(old.getTime() + 2400000).toISOString() });
  assert.equal(r.success, false);
  assert.match(msg(r), /7 days in the past/);
});
