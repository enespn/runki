const test = require("node:test");
const assert = require("node:assert/strict");
const { searchQuerySchema, reverseQuerySchema } = require("../../src/validators/geocodeValidator");
const { createPathSchema, updatePathSchema } = require("../../src/validators/pathValidator");

test("search query: defaults, coercion, bounds", () => {
  assert.equal(searchQuerySchema.parse({ q: " Milan " }).limit, 5);
  assert.equal(searchQuerySchema.parse({ q: "ab", limit: "10" }).limit, 10);
  assert.ok(!searchQuerySchema.safeParse({ q: "a" }).success);
  assert.ok(!searchQuerySchema.safeParse({ q: "x".repeat(101) }).success);
  assert.ok(!searchQuerySchema.safeParse({}).success);
  assert.ok(!searchQuerySchema.safeParse({ q: "ab", limit: "0" }).success);
  assert.ok(!searchQuerySchema.safeParse({ q: "ab", limit: "11" }).success);
  assert.ok(!searchQuerySchema.safeParse({ q: "ab", limit: "2.5" }).success);
});

test("reverse query: coercion and ranges", () => {
  assert.deepEqual(reverseQuerySchema.parse({ lat: "41.01", lng: "28.97" }), { lat: 41.01, lng: 28.97 });
  assert.ok(!reverseQuerySchema.safeParse({ lat: "91", lng: "0" }).success);
  assert.ok(!reverseQuerySchema.safeParse({ lat: "0", lng: "181" }).success);
  assert.ok(!reverseQuerySchema.safeParse({ lat: "abc", lng: "0" }).success);
  assert.ok(!reverseQuerySchema.safeParse({ lat: "0" }).success);
});

test("path schemas: labels optional/max 120, rename 1-100", () => {
  const base = { name: "n", start_lat: 1, start_lng: 1, end_lat: 2, end_lng: 2 };
  assert.equal(createPathSchema.parse(base).start_label, null);
  assert.equal(createPathSchema.parse({ ...base, start_label: "A" }).start_label, "A");
  assert.ok(!createPathSchema.safeParse({ ...base, end_label: "x".repeat(121) }).success);
  assert.ok(updatePathSchema.safeParse({ name: "ok" }).success);
  assert.ok(!updatePathSchema.safeParse({ name: "  " }).success);
  assert.ok(!updatePathSchema.safeParse({ name: "x".repeat(101) }).success);
});
