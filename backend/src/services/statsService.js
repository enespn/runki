const { QueryTypes } = require("sequelize");
const { sequelize, Run, Path } = require("../models");
const { toRunDto } = require("../utils/serializers");

const WEEKS = 12;
const q = (sql, bind) => sequelize.query(sql, { bind, type: QueryTypes.SELECT });

// All aggregation is done in SQL. Weeks start on Monday in the given IANA time zone ($2);
// a run belongs to the local day/week of its started_at.
exports.getStats = async (userId, tz) => {
  const [totals, paths, thisWeek, best, streak, weekly, longest] = await Promise.all([
    q(
      `SELECT COALESCE(SUM(distance), 0)::float8 AS distance, COALESCE(SUM(duration), 0)::float8 AS duration,
              COUNT(*)::int AS runs FROM runs WHERE user_id = $1`,
      [userId]
    ),
    q(
      `SELECT COUNT(*) FILTER (WHERE completed)::int AS done, COUNT(*) FILTER (WHERE NOT completed)::int AS active
       FROM paths WHERE user_id = $1`,
      [userId]
    ),
    q(
      `SELECT COALESCE(SUM(distance), 0)::float8 AS distance, COUNT(*)::int AS runs FROM runs
       WHERE user_id = $1 AND (started_at AT TIME ZONE $2) >= date_trunc('week', now() AT TIME ZONE $2)`,
      [userId, tz]
    ),
    q(
      `SELECT MIN(duration / (distance / 1000.0))::float8 AS pace FROM runs
       WHERE user_id = $1 AND distance >= 1000`,
      [userId]
    ),
    q(
      `WITH days AS (SELECT DISTINCT (started_at AT TIME ZONE $2)::date AS d FROM runs WHERE user_id = $1),
            g AS (SELECT d, d - (ROW_NUMBER() OVER (ORDER BY d))::int AS grp FROM days),
            isl AS (SELECT COUNT(*)::int AS n, MAX(d) AS last_day FROM g GROUP BY grp)
       SELECT n FROM isl WHERE last_day >= (now() AT TIME ZONE $2)::date - 1
       ORDER BY last_day DESC LIMIT 1`,
      [userId, tz]
    ),
    q(
      `WITH weeks AS (
         SELECT date_trunc('week', now() AT TIME ZONE $2) - (n * INTERVAL '7 days') AS ws
         FROM generate_series(0, ${WEEKS - 1}) AS n
       )
       SELECT to_char(w.ws, 'YYYY-MM-DD') AS week_start,
              COALESCE(SUM(r.distance), 0)::float8 AS distance, COUNT(r.id)::int AS runs
       FROM weeks w
       LEFT JOIN runs r ON r.user_id = $1
         AND r.started_at >= (w.ws AT TIME ZONE $2)
         AND r.started_at < ((w.ws + INTERVAL '7 days') AT TIME ZONE $2)
       GROUP BY w.ws ORDER BY w.ws ASC`,
      [userId, tz]
    ),
    Run.findOne({
      where: { user_id: userId },
      include: [{ model: Path, attributes: ["name"], required: true }],
      order: [
        ["distance", "DESC"],
        ["started_at", "DESC"],
        ["id", "DESC"],
      ],
    }),
  ]);

  return {
    totals: {
      distance: totals[0].distance,
      duration: totals[0].duration,
      runs: totals[0].runs,
      paths_completed: paths[0].done,
      paths_active: paths[0].active,
    },
    this_week: { distance: thisWeek[0].distance, runs: thisWeek[0].runs },
    longest_run: longest ? { ...toRunDto(longest), path_name: longest.Path.name } : null,
    best_pace_sec_per_km: best[0].pace ?? null,
    current_streak_days: streak[0] ? streak[0].n : 0,
    weekly,
  };
};
