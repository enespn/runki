const { z } = require("zod");

// Lenient on purpose: a missing/non-string token is an authentication failure (401 from the service),
// not a 400, so it is normalised to a trimmed string ("" when absent).
const tokenField = (field) =>
  z.preprocess((body) => {
    const raw = body && typeof body === "object" ? body[field] : undefined;
    return { [field]: typeof raw === "string" ? raw.trim().slice(0, 8192) : "" };
  }, z.object({ [field]: z.string() }));

exports.googleLoginSchema = tokenField("id_token");
exports.refreshTokenSchema = tokenField("refresh_token");

// ---- E-mail / password ----
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
// bcrypt only uses the first 72 BYTES, so the limit is enforced in bytes (== characters for ASCII).
const newPassword = z
  .string()
  .min(8, "must be at least 8 characters")
  .refine((v) => Buffer.byteLength(v, "utf8") <= 72, "must be at most 72 bytes")
  .refine((v) => /\p{L}/u.test(v) && /\p{Nd}/u.test(v), "must contain at least one letter and one digit");
const code = z.string().trim().regex(/^\d{6}$/, "must be a 6-digit code");

exports.registerSchema = z.object({
  email,
  password: newPassword,
  name: z.string().trim().min(1).max(100),
});
// The password is chosen at verification time (see passwordAuthService.register).
exports.verifyRegistrationSchema = z.object({ email, code, password: newPassword });
exports.emailOnlySchema = z.object({ email });
exports.loginSchema = z.object({ email, password: z.string().min(1).max(200) });
exports.resetPasswordSchema = z.object({ email, code, new_password: newPassword });
exports.accountDeletionConfirmSchema = z.object({ email, code });
