const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const config = require("../config/env");

const PUBLIC_DIR = path.join(__dirname, "..", "..", "public");
const read = (...p) => fs.readFileSync(path.join(PUBLIC_DIR, ...p), "utf8");

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const cache = new Map();
const cached = (key, load) => {
  if (!cache.has(key)) cache.set(key, load());
  return cache.get(key);
};

const sendLegal = (file) => (req, res) => {
  res.type("html").send(cached(file, () => read("legal", file)));
};
exports.privacyEn = sendLegal("privacy-en.html");
exports.privacyTr = sendLegal("privacy-tr.html");

// Self-contained page with inline CSS/JS: gets its own per-request nonce CSP (the global CSP stays strict).
exports.accountDeletion = (req, res) => {
  const nonce = crypto.randomBytes(16).toString("base64");
  const html = cached("account-deletion.html", () => read("account-deletion.html"))
    .replaceAll("{{NONCE}}", nonce)
    .replaceAll("{{DEVELOPER}}", escapeHtml(config.appDeveloperName))
    .replaceAll("{{GRACE_DAYS}}", String(config.accountDeletion.graceDays));
  res.set(
    "Content-Security-Policy",
    [
      "default-src 'none'",
      `script-src 'nonce-${nonce}'`,
      `style-src 'self' 'nonce-${nonce}'`,
      "connect-src 'self'",
      "form-action 'self'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
    ].join("; ")
  );
  res.set("Cache-Control", "no-store");
  res.type("html").send(html);
};
