process.env.JWT_SECRET ||= "x".repeat(32);
for (const k of ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD"]) process.env[k] ||= "1";

const test = require("node:test");
const assert = require("node:assert/strict");
const { createGeocoder, normalizePlace } = require("../../src/services/geocodeService");

const sample = {
  lat: "41.0091982",
  lon: "28.9662187",
  name: "İstanbul",
  display_name: "İstanbul, Marmara Bölgesi, Türkiye",
  address: { province: "İstanbul", country: "Türkiye" },
};

const okFetch = (body, calls) => async (url, init) => {
  calls.push({ url, init });
  return { ok: true, json: async () => body };
};

test("normalizePlace maps Nominatim item", () => {
  const p = normalizePlace(sample);
  assert.equal(p.name, "İstanbul");
  assert.equal(p.lat, 41.0091982);
  assert.equal(p.lng, 28.9662187);
  assert.equal(p.label, "İstanbul, Türkiye");
});

test("normalizePlace falls back to address / display_name and rejects bad items", () => {
  assert.equal(
    normalizePlace({ lat: "1", lon: "2", address: { town: "Foo", state: "Bar", country: "Baz" } }).label,
    "Foo, Bar, Baz"
  );
  assert.equal(normalizePlace({ lat: "1", lon: "2", display_name: "Only, Rest" }).name, "Only");
  assert.equal(normalizePlace({ lat: "x", lon: "2", name: "n" }), null);
  assert.equal(normalizePlace(null), null);
});

test("search sends UA + accept-language, caches repeated queries", async () => {
  const calls = [];
  const g = createGeocoder({ fetchImpl: okFetch([sample], calls), minIntervalMs: 0, userAgent: "Test/1" });
  const a = await g.search("Istanbul", 5);
  const b = await g.search(" istanbul ", 5);
  assert.deepEqual(a, b);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].init.headers["User-Agent"], "Test/1");
  assert.match(calls[0].url, /accept-language=tr%2Cen/);
  await g.search("istanbul", 3); // different limit -> new call
  assert.equal(calls.length, 2);
});

test("cache expires after TTL and respects LRU limit", async () => {
  let t = 0;
  const calls = [];
  const g = createGeocoder({
    fetchImpl: okFetch([sample], calls),
    minIntervalMs: 0,
    now: () => t,
    ttlMs: 1000,
    maxEntries: 2,
  });
  await g.search("aa");
  t = 1001;
  await g.search("aa");
  assert.equal(calls.length, 2);
  await g.search("bb");
  await g.search("cc");
  assert.equal(g.cache.size, 2);
});

test("throttle spaces provider calls by minIntervalMs", async () => {
  let t = 0;
  const starts = [];
  const fetchImpl = async () => {
    starts.push(t);
    return { ok: true, json: async () => [] };
  };
  const g = createGeocoder({
    fetchImpl,
    now: () => t,
    sleep: async (ms) => {
      t += ms;
    },
    minIntervalMs: 1000,
  });
  await Promise.all([g.search("aa"), g.search("bb"), g.search("cc")]);
  assert.deepEqual(starts, [0, 1000, 2000]);
});

test("reverse returns null on provider 'error' and 502 on failures", async () => {
  const g1 = createGeocoder({ fetchImpl: okFetch({ error: "Unable to geocode" }, []), minIntervalMs: 0 });
  assert.equal(await g1.reverse(0, 0), null);
  const g2 = createGeocoder({
    fetchImpl: async () => {
      throw new Error("boom");
    },
    minIntervalMs: 0,
  });
  await assert.rejects(g2.search("zz"), (e) => e.statusCode === 502);
  const g3 = createGeocoder({ fetchImpl: async () => ({ ok: false, status: 429 }), minIntervalMs: 0 });
  await assert.rejects(g3.reverse(1, 1), (e) => e.statusCode === 502);
});

test("maxWaitMs rejects when provider is too slow", async () => {
  const g = createGeocoder({ fetchImpl: () => new Promise(() => {}), minIntervalMs: 0 });
  await assert.rejects(g.reverse(5, 5, { maxWaitMs: 20 }), (e) => e.statusCode === 502);
});

test("normalizePlace preferAddress uses city instead of neighbourhood name", () => {
  const item = {
    lat: "41.0093709",
    lon: "28.9706351",
    name: "Molla Fenari Mahallesi",
    address: { suburb: "Molla Fenari Mahallesi", city: "İstanbul", town: "Fatih", province: "İstanbul", country: "Türkiye" },
  };
  const p = normalizePlace(item, { preferAddress: true });
  assert.equal(p.name, "İstanbul");
  assert.equal(p.label, "İstanbul, Türkiye");
  assert.equal(normalizePlace(item).name, "Molla Fenari Mahallesi");
});

test("queue is bounded: cache misses beyond maxQueue get 503 GEOCODE_BUSY; cache hits still work", async () => {
  const gates = [];
  const slowFetch = async () => {
    await new Promise((r) => gates.push(r));
    return { ok: true, json: async () => [sample] };
  };
  const g = createGeocoder({ fetchImpl: slowFetch, minIntervalMs: 0, maxQueue: 2 });
  const p1 = g.search("a");
  const p2 = g.search("b");
  await assert.rejects(() => g.search("c"), { statusCode: 503, code: "GEOCODE_BUSY" });
  // release the queued jobs
  for (let i = 0; i < 2; i += 1) {
    while (!gates.length) await new Promise((r) => setImmediate(r));
    gates.shift()();
  }
  await Promise.all([p1, p2]);
  assert.ok((await g.search("a")).length); // cached now, no queue involved
  const p4 = g.search("d"); // a slot is free again: accepted
  while (!gates.length) await new Promise((r) => setImmediate(r));
  gates.shift()();
  assert.ok((await p4).length);
});
