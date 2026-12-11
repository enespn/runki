const test = require("node:test");
const assert = require("node:assert/strict");
const { sequelize, User, DAY, createUser, createPath, createRun } = require("../helpers/db");
const statsService = require("../../src/services/statsService");

const users = [];
const fresh = async () => {
  const id = await createUser();
  users.push(id);
  return { id, path: await createPath(id) };
};
const ymd = (d) => d.toISOString().slice(0, 10);

test.after(async () => {
  try {
    await User.destroy({ where: { id: users } });
  } finally {
    await sequelize.close();
  }
});

test("test database is not the dev database", () => {
  assert.equal(sequelize.config.database, process.env.TEST_DB_NAME || "runki_test");
});

test("empty user: zeros, nulls and 12 empty weeks", async () => {
  const { id } = await fresh();
  const s = await statsService.getStats(id, "UTC");
  assert.deepEqual(s.totals, { distance: 0, duration: 0, runs: 0, paths_completed: 0, paths_active: 1 });
  assert.deepEqual(s.this_week, { distance: 0, runs: 0 });
  assert.equal(s.longest_run, null);
  assert.equal(s.best_pace_sec_per_km, null);
  assert.equal(s.current_streak_days, 0);
  assert.equal(s.weekly.length, 12);
  assert.ok(s.weekly.every((w) => w.distance === 0 && w.runs === 0));
  const starts = s.weekly.map((w) => w.week_start);
  assert.deepEqual([...starts].sort(), starts);
  assert.ok(starts.every((w) => new Date(`${w}T00:00:00Z`).getUTCDay() === 1), "all Mondays");
});

test("totals, longest run (with path_name), best pace excludes runs under 1 km", async () => {
  const { id, path } = await fresh();
  const now = Date.now();
  await createRun(id, path.id, new Date(now - 3 * DAY), { distance: 900, duration: 200 }); // 222 s/km but <1km
  await createRun(id, path.id, new Date(now - 2 * DAY), { distance: 2000, duration: 700 }); // 350
  const best = await createRun(id, path.id, new Date(now - 1 * DAY), { distance: 10000, duration: 3000 }); // 300
  const s = await statsService.getStats(id, "UTC");
  assert.equal(s.totals.runs, 3);
  assert.equal(s.totals.distance, 12900);
  assert.equal(s.totals.duration, 3900);
  assert.equal(s.best_pace_sec_per_km, 300);
  assert.equal(s.longest_run.id, best.id);
  assert.equal(s.longest_run.path_name, "P");
  assert.equal(s.longest_run.distance, 10000);
  assert.ok(typeof s.longest_run.started_at === "string");
});

test("paths_completed / paths_active", async () => {
  const { id } = await fresh();
  await createPath(id, { completed: true });
  const s = await statsService.getStats(id, "UTC");
  assert.equal(s.totals.paths_completed, 1);
  assert.equal(s.totals.paths_active, 1);
});

test("streak: consecutive days ending today or yesterday; gap breaks; stale = 0", async () => {
  const now = Date.now();
  let u = await fresh();
  for (const d of [0, 1, 2, 4]) await createRun(u.id, u.path.id, new Date(now - d * DAY));
  assert.equal((await statsService.getStats(u.id, "UTC")).current_streak_days, 3);

  u = await fresh();
  for (const d of [1, 2]) await createRun(u.id, u.path.id, new Date(now - d * DAY));
  assert.equal((await statsService.getStats(u.id, "UTC")).current_streak_days, 2);

  u = await fresh();
  await createRun(u.id, u.path.id, new Date(now - 2 * DAY));
  assert.equal((await statsService.getStats(u.id, "UTC")).current_streak_days, 0);

  u = await fresh();
  await createRun(u.id, u.path.id, new Date(now));
  await createRun(u.id, u.path.id, new Date(now - 1000)); // same day counts once
  assert.equal((await statsService.getStats(u.id, "UTC")).current_streak_days, 1);
});

test("time zone boundary: Istanbul Monday 01:00 (= UTC Sunday 22:00) lands in the Monday week", async () => {
  const { id, path } = await fresh();
  const mondayUtc = new Date();
  mondayUtc.setUTCHours(0, 0, 0, 0);
  mondayUtc.setUTCDate(mondayUtc.getUTCDate() - ((mondayUtc.getUTCDay() + 6) % 7) - 14); // Monday, 2 weeks back
  const run = new Date(mondayUtc.getTime() - 2 * 3600 * 1000); // Sunday 22:00 UTC
  await createRun(id, path.id, run, { distance: 4000, duration: 1200 });

  const ist = await statsService.getStats(id, "Europe/Istanbul");
  const utc = await statsService.getStats(id, "UTC");
  const istWeek = ist.weekly.find((w) => w.runs === 1);
  const utcWeek = utc.weekly.find((w) => w.runs === 1);
  assert.equal(istWeek.week_start, ymd(mondayUtc));
  assert.equal(utcWeek.week_start, ymd(new Date(mondayUtc.getTime() - 7 * DAY)));
  assert.equal(istWeek.distance, 4000);
  assert.equal(ist.weekly.length, 12);
});

test("this_week counts runs since local Monday 00:00 only", async () => {
  const { id, path } = await fresh();
  await createRun(id, path.id, new Date(Date.now() - 8 * DAY), { distance: 3000, duration: 900 });
  await createRun(id, path.id, new Date(Date.now() - 100), { distance: 1000, duration: 300 });
  const s = await statsService.getStats(id, "UTC");
  assert.equal(s.this_week.runs, 1);
  assert.equal(s.this_week.distance, 1000);
  assert.equal(s.totals.runs, 2);
});

test("only the user's own data is aggregated", async () => {
  const a = await fresh();
  const b = await fresh();
  await createRun(a.id, a.path.id, new Date());
  assert.equal((await statsService.getStats(b.id, "UTC")).totals.runs, 0);
});
