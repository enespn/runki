// Loads .env FIRST, then validates required variables. Require this before anything else.
require("dotenv").config();
const { resolveDbEnv } = require("./dbEnv");

const required = ["DB_HOST", "DB_PORT", "DB_NAME", "DB_USER", "DB_PASSWORD", "JWT_SECRET"];

const missing = required.filter((k) => !process.env[k]);
if (missing.length) {
  console.error(`Missing required environment variables: ${missing.join(", ")}`);
  process.exit(1);
}
if (process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET must be at least 32 characters long.");
  process.exit(1);
}

const positiveInt = (value, fallback) => {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : fallback;
};

// TRUST_PROXY: number of reverse-proxy hops in front of the API (e.g. 1 behind a tunnel), or a comma-separated
// list of trusted proxy subnets/names. Unset/false = do not trust X-Forwarded-* (default). "true" is rejected:
// it would let any client spoof its IP.
const parseTrustProxy = (value) => {
  const v = (value || "").trim();
  if (!v || v.toLowerCase() === "false") return false;
  if (v.toLowerCase() === "true") {
    console.error('TRUST_PROXY=true is not allowed; use a hop count (e.g. 1) or a subnet list.');
    process.exit(1);
  }
  return /^\d+$/.test(v) ? Number(v) : v;
};

module.exports = {
  port: Number(process.env.PORT) || 3000,
  nodeEnv: process.env.NODE_ENV || "development",
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  // Secret for /internal/* cron endpoints (Cloud Scheduler). Unset => those endpoints answer 404.
  cronSecret: process.env.CRON_SECRET || "",
  dbSync: process.env.DB_SYNC === "true",
  geocoder: {
    baseUrl: process.env.GEOCODER_BASE_URL || "https://nominatim.openstreetmap.org",
    userAgent: process.env.GEOCODER_USER_AGENT || "Runki/1.0 (dev)",
    timeoutMs: Number(process.env.GEOCODER_TIMEOUT_MS) || 5000,
  },
  auth: {
    googleWebClientId: (process.env.GOOGLE_WEB_CLIENT_ID || "").trim(),
    jwtSecret: process.env.JWT_SECRET,
    jwtIssuer: "runki-api",
    jwtAudience: "runki-app",
    accessTtlSeconds: positiveInt(process.env.JWT_ACCESS_TTL, 900), // JWT_ACCESS_TTL is in SECONDS
    refreshTtlDays: positiveInt(process.env.JWT_REFRESH_TTL_DAYS, 30),
  },
  mail: {
    host: process.env.SMTP_HOST || "smtp.gmail.com",
    port: positiveInt(process.env.SMTP_PORT, 587),
    user: (process.env.SMTP_USER || "").trim(),
    pass: process.env.SMTP_PASS || "",
    from: (process.env.MAIL_FROM || process.env.SMTP_USER || "").trim(),
  },
  accountDeletion: { graceDays: positiveInt(process.env.ACCOUNT_DELETION_GRACE_DAYS, 14) },
  appDeveloperName: (process.env.APP_DEVELOPER_NAME || "").trim() || "Runki",
  db: resolveDbEnv(),
};
