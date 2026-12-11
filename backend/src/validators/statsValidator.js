const { z } = require("zod");

const isValidTimeZone = (tz) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return /^[A-Za-z0-9_+\-/]+$/.test(tz);
  } catch {
    return false;
  }
};

const statsQuerySchema = z.object({
  tz: z
    .string()
    .refine(isValidTimeZone, "tz must be a valid IANA time zone, e.g. Europe/Istanbul")
    .default("UTC"),
});

const MAX_LIMIT = 50;

// Cursor: "<started_at ISO>|<run id>" (opaque to clients). A bare ISO date-time is also accepted.
const parseCursor = (s) => {
  const [iso, idPart, ...rest] = s.split("|");
  if (rest.length) return null;
  const at = new Date(iso);
  if (!z.iso.datetime({ offset: true }).safeParse(iso).success || Number.isNaN(at.getTime())) return null;
  if (idPart === undefined) return { at, id: null };
  if (!/^[1-9]\d{0,9}$/.test(idPart) || Number(idPart) > 2147483647) return null;
  return { at, id: Number(idPart) };
};

const listRunsQuerySchema = z.object({
  limit: z
    .string()
    .regex(/^\d+$/, "limit must be an integer between 1 and 50")
    .transform(Number)
    .refine((n) => n >= 1 && n <= MAX_LIMIT, "limit must be an integer between 1 and 50")
    .default(20),
  before: z
    .string()
    .transform((s, ctx) => {
      const c = parseCursor(s);
      if (!c) ctx.addIssue({ code: "custom", message: "before must be a cursor returned by the API" });
      return c;
    })
    .optional(),
});

module.exports = { statsQuerySchema, listRunsQuerySchema, parseCursor };
