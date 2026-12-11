const test = require("node:test");
const assert = require("node:assert/strict");
const { sequelize, User, DAY, createUser, createPath, createRun } = require("../helpers/db");
const runService = require("../../src/services/runService");
const { parseCursor } = require("../../src/validators/statsValidator");

let uid;
let other;
const ids = [];

test.before(async () => {
  uid = await createUser();
  other = await createUser();
  const p = await createPath(uid);
  const op = await createPath(other);
  const t = new Date(Date.now() - 10 * DAY);
  // newest first expected: r5 (t+2d), then r4,r3,r2 (equal started_at, id DESC), then r1 (t)
  const r1 = await createRun(uid, p.id, t);
  const r2 = await createRun(uid, p.id, new Date(t.getTime() + DAY));
  const r3 = await createRun(uid, p.id, new Date(t.getTime() + DAY));
  const r4 = await createRun(uid, p.id, new Date(t.getTime() + DAY));
  const r5 = await createRun(uid, p.id, new Date(t.getTime() + 2 * DAY));
  await createRun(other, op.id, new Date());
  ids.push(r5.id, r4.id, r3.id, r2.id, r1.id);
});

test.after(async () => {
  try {
    await User.destroy({ where: { id: [uid, other] } });
  } finally {
    await sequelize.close();
  }
});

test("paginates with a stable cursor across equal started_at, no gaps or duplicates", async () => {
  const seen = [];
  let before;
  let pages = 0;
  do {
    const page = await runService.listHistory(uid, { limit: 2, before });
    seen.push(...page.items.map((r) => r.id));
    pages++;
    before = page.next_cursor ? parseCursor(page.next_cursor) : undefined;
  } while (before && pages < 10);
  assert.deepEqual(seen, ids);
  assert.equal(pages, 3);
});

test("items include path name/end_label; other users' runs are never returned", async () => {
  const page = await runService.listHistory(uid, { limit: 50 });
  assert.equal(page.items.length, 5);
  assert.equal(page.next_cursor, null);
  assert.equal(page.items[0].Path.name, "P");
  assert.equal(page.items[0].Path.end_label, "End");
});

test("exactly-full last page has no next_cursor", async () => {
  const page = await runService.listHistory(uid, { limit: 5 });
  assert.equal(page.next_cursor, null);
});

test("plain ISO `before` works as started_at < before", async () => {
  const all = await runService.listHistory(uid, { limit: 50 });
  const before = parseCursor(all.items[0].started_at.toISOString());
  const page = await runService.listHistory(uid, { limit: 50, before });
  assert.equal(page.items.length, 4);
});
