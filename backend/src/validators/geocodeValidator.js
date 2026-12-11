const { z } = require("zod");

// Query values arrive as strings; coerce them explicitly.
const numStr = (label) =>
  z
    .string({ error: `${label} is required` })
    .trim()
    .min(1, `${label} is required`)
    .transform((v) => Number(v))
    .pipe(z.number({ error: `${label} must be a number` }).finite(`${label} must be a number`));

const searchQuerySchema = z.object({
  q: z
    .string({ error: "q is required" })
    .trim()
    .min(2, "q must be at least 2 characters")
    .max(100, "q must be at most 100 characters"),
  limit: z
    .string()
    .optional()
    .transform((v) => (v === undefined || v === "" ? 5 : Number(v)))
    .pipe(
      z
        .number({ error: "limit must be an integer" })
        .int("limit must be an integer")
        .min(1, "limit must be between 1 and 10")
        .max(10, "limit must be between 1 and 10")
    ),
});

const reverseQuerySchema = z.object({
  lat: numStr("lat").pipe(z.number().min(-90, "lat must be in [-90, 90]").max(90, "lat must be in [-90, 90]")),
  lng: numStr("lng").pipe(
    z.number().min(-180, "lng must be in [-180, 180]").max(180, "lng must be in [-180, 180]")
  ),
});

module.exports = { searchQuerySchema, reverseQuerySchema };
