const nodemailer = require("nodemailer");
const config = require("../config/env");

const { host, port, user, pass, from } = config.mail;
const smtpConfigured = Boolean(user && pass);

let transport = null;
const getTransport = () => {
  if (!transport) {
    transport = nodemailer.createTransport({ host, port, secure: port === 465, requireTLS: port !== 465, auth: { user, pass } });
  }
  return transport;
};

// Test injection point: fn({ to, subject, text, purpose, code }) replaces actual delivery.
let override = null;
exports.setSender = (fn) => {
  override = fn || null;
};

const SUBJECTS = {
  verify_email: "Your Runki verification code",
  reset_password: "Your Runki password reset code",
  delete_account: "Your Runki account deletion code",
};
const BODIES = {
  verify_email: (code, mins) =>
    `Your Runki verification code is ${code}.\nIt expires in ${mins} minutes. If you did not sign up, ignore this e-mail.`,
  reset_password: (code, mins) =>
    `Your Runki password reset code is ${code}.\nIt expires in ${mins} minutes. If you did not request this, ignore this e-mail.`,
  delete_account: (code, mins) =>
    `Your Runki account deletion code is ${code}.\nIt expires in ${mins} minutes. Entering it deactivates your account now; the account and all its data are permanently deleted after the grace period. If you did not request this, ignore this e-mail.`,
};

exports.sendCode = async ({ to, purpose, code, ttlMinutes }) => {
  const msg = { to, subject: SUBJECTS[purpose], text: BODIES[purpose](code, ttlMinutes) };
  if (override) return override({ ...msg, purpose, code });
  if (!smtpConfigured) {
    if (config.nodeEnv === "production") throw new Error("SMTP is not configured.");
    console.log(`[DEV MAIL] to=${to} purpose=${purpose} code=${code}`);
    return;
  }
  await getTransport().sendMail({ from, ...msg });
};
