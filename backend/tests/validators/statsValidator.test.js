const test = require("node:test");
const assert = require("node:assert/strict");
const { statsQuerySchema, listRunsQuerySchema, parseCursor } = require("../../src/validators/statsValidator");

test("tz: default UTC, valid IANA ok, invalid rejected", () => {
  assert.equal(statsQuerySchema.parse({}).tz, "UTC");
  assert.equal(statsQuerySchema.parse({ tz: "Europe/Istanbul" }).tz, "Europe/Istanbul");
  assert.equal(statsQuerySchema.safeParse({ tz: "Mars/Olympus" }).success, false);
  assert.equal(statsQuerySchema.safeParse({ tz: "x'; DROP TABLE runs;--" }).success, false);
});

test("limit: default 20, 1-50 only", () => {
  assert.equal(listRunsQuerySchema.parse({}).limit, 20);
  assert.equal(listRunsQuerySchema.parse({ limit: "50" }).limit, 50);
  for (const l of ["0", "51", "-1", "abc", "1.5"]) {
    assert.equal(listRunsQuerySchema.safeParse({ limit: l }).success, false, l);
  }
});

test("before: composite and plain ISO cursors; garbage rejected", () => {
  const c = parseCursor("2025-01-02T03:04:05.000Z|42");
  assert.equal(c.id, 42);
  assert.equal(c.at.toISOString(), "2025-01-02T03:04:05.000Z");
  assert.equal(parseCursor("2025-01-02T03:04:05.000Z").id, null);
  for (const bad of ["nope", "2025-01-02T03:04:05.000Z|x", "2025-01-02T03:04:05.000Z|1|2", "|5"]) {
    assert.equal(parseCursor(bad), null, bad);
  }
  assert.equal(listRunsQuerySchema.safeParse({ before: "garbage" }).success, false);
});
