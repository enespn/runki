const authService = require("../services/authService");
const { toSessionDto } = require("../utils/serializers");

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

const userAgent = (req) => req.get("user-agent") || null;

exports.google = wrap(async (req, res) => {
  const result = await authService.loginWithGoogle(req.body.id_token, userAgent(req));
  res.json({ success: true, data: toSessionDto(result, { isNewUser: result.is_new_user }) });
});

exports.refresh = wrap(async (req, res) => {
  const result = await authService.refresh(req.body.refresh_token, userAgent(req));
  res.json({ success: true, data: toSessionDto(result) });
});

exports.logout = wrap(async (req, res) => {
  await authService.logout(req.body.refresh_token);
  res.json({ success: true, data: null });
});

// ---- E-mail / password ----
const passwordAuth = require("../services/passwordAuthService");

exports.register = wrap(async (req, res) => {
  const r = await passwordAuth.register(req.body, userAgent(req));
  if (r.pending) {
    return res.status(202).json({ success: true, data: { status: "verification_required", email: r.email } });
  }
  res.json({ success: true, data: toSessionDto(r.session) });
});

exports.verifyRegistration = wrap(async (req, res) => {
  const session = await passwordAuth.verifyRegistration(req.body, userAgent(req));
  res.json({ success: true, data: toSessionDto(session) });
});

exports.resendVerification = wrap(async (req, res) => {
  await passwordAuth.resendVerification(req.body);
  res.json({ success: true, data: null });
});

exports.login = wrap(async (req, res) => {
  const session = await passwordAuth.login(req.body, userAgent(req));
  res.json({ success: true, data: toSessionDto(session) });
});

exports.forgotPassword = wrap(async (req, res) => {
  await passwordAuth.forgotPassword(req.body);
  res.json({ success: true, data: null });
});

exports.resetPassword = wrap(async (req, res) => {
  const session = await passwordAuth.resetPassword(req.body, userAgent(req));
  res.json({ success: true, data: toSessionDto(session) });
});
