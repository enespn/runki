// `npm run seed:demo`: creates/updates the App Store review demo account (verified e-mail/password) with
// two sample routes and a few past runs. Idempotent: the demo user's routes/runs are recreated each time.
const config = require("../src/config/env"); // loads .env first
const bcrypt = require("bcryptjs");
const { sequelize, User, Path, Run } = require("../src/models");
const { haversineDistance, interpolateGreatCircle } = require("../src/utils/geo");

const email = (process.env.DEMO_EMAIL || "").trim().toLowerCase();
const password = process.env.DEMO_PASSWORD || "";
if (!email || !password) {
  console.error("DEMO_EMAIL and DEMO_PASSWORD must be set.");
  process.exit(1);
}
if (password.length < 8 || Buffer.byteLength(password, "utf8") > 72) {
  console.error("DEMO_PASSWORD must be 8-72 bytes.");
  process.exit(1);
}

const DAY = 86400000;
const ROUTES = [
  { name: "Istanbul to Milan", start_label: "Istanbul", end_label: "Milan", start: [41.0082, 28.9784], end: [45.4642, 9.19], runs: [5200, 8000, 10100] },
  { name: "Antalya to Ankara", start_label: "Antalya", end_label: "Ankara", start: [36.8969, 30.7133], end: [39.9334, 32.8597], runs: [3000, 6500] },
];

(async () => {
  await sequelize.authenticate();
  const password_hash = await bcrypt.hash(password, 10);
  const fields = { name: "Demo Runner", password_hash, email_verified: true, deactivated_at: null };
  const existing = await User.findOne({ where: { email } });
  const user = existing ? await existing.update(fields) : await User.create({ email, ...fields });

  await sequelize.transaction(async (transaction) => {
    await Path.destroy({ where: { user_id: user.id }, transaction }); // runs cascade
    for (const r of ROUTES) {
      const [start, end] = [{ lat: r.start[0], lng: r.start[1] }, { lat: r.end[0], lng: r.end[1] }];
      const total = haversineDistance(start, end);
      const done = r.runs.reduce((a, b) => a + b, 0);
      const cur = interpolateGreatCircle(start, end, done / total);
      const path = await Path.create(
        {
          user_id: user.id, name: r.name, start_label: r.start_label, end_label: r.end_label,
          start_lat: start.lat, start_lng: start.lng, end_lat: end.lat, end_lng: end.lng,
          current_lat: cur.lat, current_lng: cur.lng, completed_distance: done, total_distance: total, completed: false,
        },
        { transaction }
      );
      for (const [i, distance] of r.runs.entries()) {
        const duration = Math.round(distance * 0.33); // ~5:30 min/km
        const started = new Date(Date.now() - (r.runs.length - i) * 2 * DAY);
        await Run.create(
          { user_id: user.id, path_id: path.id, distance, duration, started_at: started, ended_at: new Date(started.getTime() + duration * 1000) },
          { transaction }
        );
      }
    }
  });
  console.log(`Demo account ready (${config.nodeEnv}): ${ROUTES.length} routes.`);
  await sequelize.close();
})().catch((e) => {
  console.error("Seed failed:", e.message);
  process.exit(1);
});
