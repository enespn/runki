const bcrypt = require("bcryptjs");
const { UniqueConstraintError } = require("sequelize");
const { sequelize, User } = require("../models");
const authService = require("./authService");
const tokenService = require("./tokenService");
const emailCodeService = require("./emailCodeService");
const mailService = require("./mailService");
const AppError = require("../utils/AppError");
const background = require("../utils/background");
const { createAttemptLimiter } = require("../utils/attemptLimiter");

const BCRYPT_ROUNDS = 10;
// Compared against when the account does not exist, so login time does not reveal account existence.
const DUMMY_HASH = bcrypt.hashSync("runki-dummy-password", BCRYPT_ROUNDS);

const findByEmail = (email, transaction) => User.findOne({ where: { email }, transaction });

// Per-account (e-mail) failed-login throttle, independent of the per-IP limiter: 10 failures / 15 min => 429.
const LOGIN_MAX_FAILURES = 10;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const loginLimiter = createAttemptLimiter({ max: LOGIN_MAX_FAILURES, windowMs: LOGIN_WINDOW_MS });
exports.loginLimiter = loginLimiter;

// Delivery runs in the background and its failure never changes API behaviour (response time must not reveal
// whether a mail was sent; the user can request a new code).
const sendCodeSafe = (user, purpose, code) =>
  background.run(`${purpose} e-mail`, () =>
    mailService.sendCode({ to: user.email, purpose, code, ttlMinutes: emailCodeService.ttlMinutes })
  );

const invalidCode = () => new AppError("Invalid or expired code.", 400, "INVALID_CODE");

// -> { session } (200) or { pending: true, email } (202)
// A pending (unverified) account has NO password until /register/verify: the password is chosen by whoever
// holds the e-mailed code (the mailbox owner), so a third party re-registering cannot set it.
exports.register = async ({ email, password, name }, userAgent) => {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const existing = await findByEmail(email);

    if (!existing) {
      try {
        const { user, code } = await sequelize.transaction(async (transaction) => {
          const u = await User.create({ email, name, password_hash: null, email_verified: false }, { transaction });
          return { user: u, code: await emailCodeService.issue(u.id, "verify_email", transaction) };
        });
        sendCodeSafe(user, "verify_email", code);
        return { pending: true, email };
      } catch (err) {
        if (err instanceof UniqueConstraintError) continue; // lost a race: re-evaluate
        throw err;
      }
    }

    if (existing.deactivated_at) throw AppError.accountDeactivated();

    if (existing.email_verified) {
      if (existing.password_hash && (await bcrypt.compare(password, existing.password_hash))) {
        const { session } = await authService.buildSession(existing, userAgent);
        return { session };
      }
      throw new AppError("An account with this e-mail already exists.", 409, "EMAIL_EXISTS");
    }

    // Pending sign-up: only (re)send a code; password/name of the pending account are not touched.
    if (await emailCodeService.isRateLimited(existing.id, "verify_email")) {
      throw new AppError("Too many verification e-mails. Try again later.", 429, "TOO_MANY_REQUESTS");
    }
    const code = await sequelize.transaction((transaction) => emailCodeService.issue(existing.id, "verify_email", transaction));
    sendCodeSafe(existing, "verify_email", code);
    return { pending: true, email };
  }
  throw new AppError("Could not complete registration. Please retry.", 409, "EMAIL_EXISTS");
};

// The password is set HERE (by the holder of the code), not at /register.
exports.verifyRegistration = async ({ email, code, password }, userAgent) => {
  const user = await findByEmail(email);
  if (!user || user.email_verified) throw invalidCode();
  if (user.deactivated_at) throw AppError.accountDeactivated();
  const row = await emailCodeService.check(user.id, "verify_email", code);
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  return sequelize.transaction(async (transaction) => {
    await emailCodeService.consume(row, transaction);
    await user.update({ password_hash: passwordHash, email_verified: true }, { transaction });
    return (await authService.buildSession(user, userAgent, transaction)).session;
  });
};

// Always resolves quickly (no information leak): everything after the lookup runs in the background.
exports.resendVerification = async ({ email }) => {
  const user = await findByEmail(email);
  if (!user || user.email_verified || user.deactivated_at) return;
  background.run("resend verification", async () => {
    if (await emailCodeService.isRateLimited(user.id, "verify_email")) return;
    const code = await sequelize.transaction((transaction) => emailCodeService.issue(user.id, "verify_email", transaction));
    sendCodeSafe(user, "verify_email", code);
  });
};

const tooManyLogins = () => new AppError("Too many failed login attempts. Try again later.", 429, "TOO_MANY_ATTEMPTS");

exports.login = async ({ email, password }, userAgent) => {
  // Checked before any lookup, for unknown e-mails too, so the 429 reveals nothing about the account.
  if (loginLimiter.isBlocked(email)) throw tooManyLogins();
  const user = await findByEmail(email);
  const matches = await bcrypt.compare(password, user?.password_hash || DUMMY_HASH);
  const fail = (error) => {
    loginLimiter.fail(email);
    return error;
  };
  if (!user) throw fail(new AppError("Invalid e-mail or password.", 401));
  if (user.deactivated_at) {
    if (!user.password_hash || matches) throw AppError.accountDeactivated();
    throw fail(new AppError("Invalid e-mail or password.", 401));
  }
  if (!user.password_hash) {
    // Pending sign-up (password is set at verification) vs. Google-only account.
    if (!user.email_verified) throw fail(new AppError("E-mail address is not verified.", 403, "EMAIL_NOT_VERIFIED"));
    throw fail(new AppError("This account has no password. Sign in with Google or reset your password.", 401, "USE_GOOGLE_OR_RESET"));
  }
  if (!matches) throw fail(new AppError("Invalid e-mail or password.", 401));
  loginLimiter.reset(email);
  if (!user.email_verified) throw new AppError("E-mail address is not verified.", 403, "EMAIL_NOT_VERIFIED");
  return (await authService.buildSession(user, userAgent)).session;
};

// Always resolves quickly (no information leak): everything after the lookup runs in the background.
// Deactivated accounts get no code (still 200).
exports.forgotPassword = async ({ email }) => {
  const user = await findByEmail(email);
  if (!user || user.deactivated_at) return;
  background.run("forgot password", async () => {
    if (await emailCodeService.isRateLimited(user.id, "reset_password")) return;
    const code = await sequelize.transaction((transaction) => emailCodeService.issue(user.id, "reset_password", transaction));
    sendCodeSafe(user, "reset_password", code);
  });
};

exports.resetPassword = async ({ email, code, new_password: newPassword }, userAgent) => {
  const user = await findByEmail(email);
  if (!user) throw invalidCode();
  if (user.deactivated_at) throw AppError.accountDeactivated();
  const row = await emailCodeService.check(user.id, "reset_password", code);
  const passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  return sequelize.transaction(async (transaction) => {
    await emailCodeService.consume(row, transaction);
    // Receiving the reset code proves e-mail ownership, so this also verifies the account.
    await user.update({ password_hash: passwordHash, email_verified: true }, { transaction });
    await emailCodeService.invalidateAll(user.id, transaction);
    await tokenService.revokeAllForUser(user.id, transaction);
    loginLimiter.reset(email);
    return (await authService.buildSession(user, userAgent, transaction)).session;
  });
};
