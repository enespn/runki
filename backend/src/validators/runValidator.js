const { z } = require("zod");

// Limits (documented in API contract).
const MAX_DISTANCE_M = 100000;
const MAX_DURATION_S = 86400;
const MAX_SPEED_MPS = 7; // ~25 km/h
const DURATION_TOLERANCE_S = 10;
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;
const MAX_PAST_DAYS = 7; // offline queue window: runs older than this are rejected

const num = (label) => z.number({ error: `${label} must be a number` });
const isoDate = (label) =>
  z.iso
    .datetime({ offset: true, error: `${label} must be an ISO 8601 date-time string` })
    .transform((s) => new Date(s));

const createRunSchema = z
  .object({
    distance: num("distance")
      .gt(0, "distance must be greater than 0")
      .max(MAX_DISTANCE_M, `distance must be at most ${MAX_DISTANCE_M} meters`),
    duration: num("duration")
      .gt(0, "duration must be greater than 0")
      .max(MAX_DURATION_S, `duration must be at most ${MAX_DURATION_S} seconds`),
    started_at: isoDate("started_at"),
    ended_at: isoDate("ended_at"),
    client_id: z.uuid({ version: "v4", error: "client_id must be a UUID v4" }).optional(),
  })
  .superRefine((v, ctx) => {
    if (!(v.started_at instanceof Date) || !(v.ended_at instanceof Date)) return;
    const elapsedMs = v.ended_at.getTime() - v.started_at.getTime();
    if (elapsedMs <= 0) {
      ctx.addIssue({ code: "custom", path: ["ended_at"], message: "ended_at must be after started_at" });
      return;
    }
    if (v.ended_at.getTime() > Date.now() + FUTURE_TOLERANCE_MS) {
      ctx.addIssue({ code: "custom", path: ["ended_at"], message: "ended_at cannot be in the future" });
    }
    if (v.started_at.getTime() < Date.now() - MAX_PAST_DAYS * 86400000) {
      ctx.addIssue({
        code: "custom",
        path: ["started_at"],
        message: `started_at cannot be more than ${MAX_PAST_DAYS} days in the past`,
      });
    }
    const elapsedS = elapsedMs / 1000;
    // duration is ACTIVE time (pauses excluded); it cannot exceed the wall-clock span.
    if (v.duration > elapsedS + DURATION_TOLERANCE_S) {
      ctx.addIssue({
        code: "custom",
        path: ["duration"],
        message: "duration (active time) cannot exceed the time between started_at and ended_at",
      });
    }
    if (v.distance / v.duration > MAX_SPEED_MPS) {
      ctx.addIssue({
        code: "custom",
        path: ["distance"],
        message: `average speed exceeds the maximum of ${MAX_SPEED_MPS} m/s (~25 km/h)`,
      });
    }
  });

const idParamSchema = z.object({
  id: z
    .string()
    .regex(/^[1-9]\d{0,9}$/, "id must be a positive integer")
    .transform(Number)
    .refine((n) => n <= 2147483647, "id must be a positive integer"),
});

module.exports = { createRunSchema, idParamSchema, MAX_SPEED_MPS, MAX_PAST_DAYS };
