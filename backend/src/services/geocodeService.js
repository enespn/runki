const config = require("../config/env");
const AppError = require("../utils/AppError");

// Provider: OpenStreetMap Nominatim. Policy: identifying User-Agent, max 1 req/sec, cache results.

const round = (n, d) => Number(n.toFixed(d));

// Normalizes one Nominatim (jsonv2 + addressdetails) item into { name, label, lat, lng }.
// preferAddress (reverse): use the settlement from the address (city/town/...) instead of the
// matched feature name, which at city zoom can be a neighbourhood (e.g. "Molla Fenari Mahallesi").
const normalizePlace = (item, { preferAddress = false } = {}) => {
  if (!item) return null;
  const lat = Number(item.lat);
  const lng = Number(item.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

  const a = item.address || {};
  const fallbackName =
    a.city || a.town || a.village || a.municipality || a.county || a.province || a.state || a.country;
  const display = typeof item.display_name === "string" ? item.display_name : "";
  const name = ((preferAddress ? fallbackName || item.name : item.name || fallbackName) || display.split(",")[0] || "").trim();
  if (!name) return null;

  const seen = new Set();
  const unique = [name, a.state || a.province, a.country].filter(Boolean).filter((p) => (seen.has(p) ? false : seen.add(p)));
  const label = unique.length > 1 ? unique.join(", ") : display || name;

  return { name, label, lat, lng };
};

class TtlLruCache {
  constructor({ ttlMs, maxEntries, now }) {
    this.ttlMs = ttlMs;
    this.maxEntries = maxEntries;
    this.now = now;
    this.map = new Map();
  }
  get(key) {
    const e = this.map.get(key);
    if (!e) return undefined;
    if (e.expires <= this.now()) {
      this.map.delete(key);
      return undefined;
    }
    this.map.delete(key); // refresh recency
    this.map.set(key, e);
    return e.value;
  }
  set(key, value) {
    this.map.delete(key);
    this.map.set(key, { value, expires: this.now() + this.ttlMs });
    while (this.map.size > this.maxEntries) this.map.delete(this.map.keys().next().value);
  }
  get size() {
    return this.map.size;
  }
}

// Factory so cache/throttle/provider can be injected in tests.
const createGeocoder = (opts = {}) => {
  const {
    baseUrl = config.geocoder.baseUrl,
    userAgent = config.geocoder.userAgent,
    timeoutMs = config.geocoder.timeoutMs,
    fetchImpl = (...args) => fetch(...args),
    now = () => Date.now(),
    sleep = (ms) => new Promise((r) => setTimeout(r, ms)),
    minIntervalMs = 1000,
    ttlMs = 24 * 60 * 60 * 1000,
    maxEntries = 500,
    maxQueue = 20, // max jobs waiting for the provider; beyond that new cache misses get 503
  } = opts;

  const cache = new TtlLruCache({ ttlMs, maxEntries, now });

  // Serial queue: each provider call starts at least minIntervalMs after the previous start.
  let tail = Promise.resolve();
  let lastStart = -Infinity;
  let queued = 0;
  const throttled = (job) => {
    if (queued >= maxQueue) throw new AppError("Geocoding is busy. Try again shortly.", 503, "GEOCODE_BUSY");
    queued += 1;
    const run = tail.then(async () => {
      const wait = lastStart + minIntervalMs - now();
      if (wait > 0) await sleep(wait);
      lastStart = now();
      return job();
    });
    tail = run.catch(() => {});
    run.then(
      () => (queued -= 1),
      () => (queued -= 1)
    );
    return run;
  };

  const callProvider = async (path, params) => {
    const url = `${baseUrl}${path}?${new URLSearchParams({
      format: "jsonv2",
      addressdetails: "1",
      "accept-language": "tr,en",
      ...params,
    })}`;
    let res;
    try {
      res = await fetchImpl(url, {
        headers: { "User-Agent": userAgent, Accept: "application/json" },
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      throw new AppError("Geocoding provider unavailable.", 502);
    }
    if (!res.ok) throw new AppError("Geocoding provider error.", 502);
    try {
      return await res.json();
    } catch (err) {
      throw new AppError("Geocoding provider returned an invalid response.", 502);
    }
  };

  const cached = async (key, load) => {
    const hit = cache.get(key);
    if (hit !== undefined) return hit;
    const value = await throttled(load);
    cache.set(key, value);
    return value;
  };

  // Rejects with 502 if the whole call (queue wait included) exceeds maxWaitMs.
  const withDeadline = (promise, maxWaitMs) => {
    if (!maxWaitMs) return promise;
    let timer;
    const timeout = new Promise((_, reject) => {
      timer = setTimeout(() => reject(new AppError("Geocoding timed out.", 502)), maxWaitMs);
    });
    return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
  };

  const search = (q, limit = 5, { maxWaitMs } = {}) => {
    const query = q.trim();
    const key = `s:${query.toLowerCase()}:${limit}`;
    const p = cached(key, async () => {
      const items = await callProvider("/search", { q: query, limit: String(limit) });
      return (Array.isArray(items) ? items : []).map(normalizePlace).filter(Boolean);
    });
    return withDeadline(p, maxWaitMs);
  };

  const reverse = (lat, lng, { maxWaitMs } = {}) => {
    const key = `r:${round(lat, 3)}:${round(lng, 3)}`;
    const p = cached(key, async () => {
      const item = await callProvider("/reverse", { lat: String(lat), lon: String(lng), zoom: "10" });
      if (!item || item.error) return null;
      return normalizePlace(item, { preferAddress: true });
    });
    return withDeadline(p, maxWaitMs);
  };

  return { search, reverse, cache };
};

module.exports = { ...createGeocoder(), createGeocoder, normalizePlace };
