const { z } = require("zod");

const num = (label) => z.number({ error: `${label} must be a number` });
const lat = (label) => num(label).min(-90).max(90);
const lng = (label) => num(label).min(-180).max(180);

const label = (field) =>
  z
    .string({ error: `${field} must be a string` })
    .trim()
    .min(1, `${field} must not be empty`)
    .max(120, `${field} must be at most 120 characters`)
    .nullish()
    .transform((v) => v ?? null);

const createPathSchema = z
  .object({
    name: z.string({ error: "name is required" }).trim().min(1).max(100),
    start_lat: lat("start_lat"),
    start_lng: lng("start_lng"),
    end_lat: lat("end_lat"),
    end_lng: lng("end_lng"),
    start_label: label("start_label"),
    end_label: label("end_label"),
  })
  .refine((v) => !(v.start_lat === v.end_lat && v.start_lng === v.end_lng), {
    message: "start and end points cannot be the same",
    path: ["end_lat"],
  });

const updatePathSchema = z.object({
  name: z.string({ error: "name is required" }).trim().min(1).max(100),
});

module.exports = { createPathSchema, updatePathSchema };
