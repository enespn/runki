const config = require("./config/env"); // must be first: loads .env
const app = require("./app");
const { sequelize } = require("./models");
const tokenService = require("./services/tokenService");
const userService = require("./services/userService");

const MAX_DB_ATTEMPTS = 10;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Retries with growing delay (1s, 2s, ... capped at 10s) so a restarting DB does not kill the API.
const connectWithRetry = async () => {
  for (let attempt = 1; attempt <= MAX_DB_ATTEMPTS; attempt++) {
    try {
      await sequelize.authenticate();
      console.log("PostgreSQL bağlantısı başarılı.");
      return;
    } catch (err) {
      console.error(`DB bağlantısı başarısız (${attempt}/${MAX_DB_ATTEMPTS}): ${err.message}`);
      if (attempt === MAX_DB_ATTEMPTS) throw err;
      const delay = Math.min(attempt * 1000, 10000);
      console.log(`${delay}ms sonra yeniden denenecek...`);
      await sleep(delay);
    }
  }
};

let server;
let shuttingDown = false;

const shutdown = (signal) => {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`${signal} alındı, kapatılıyor...`);
  const force = setTimeout(() => process.exit(1), 10000);
  force.unref();
  const closeDb = () =>
    sequelize
      .close()
      .catch((e) => console.error("DB kapatma hatası:", e))
      .finally(() => process.exit(0));
  if (server) server.close(closeDb);
  else closeDb();
};
process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

(async () => {
  try {
    await connectWithRetry();

    if (config.dbSync) {
      await sequelize.sync({ alter: true });
      console.log("DB_SYNC=true: tablolar senkronize edildi (sadece geliştirme).");
    }

    if (!config.auth.googleWebClientId) {
      console.warn("UYARI: GOOGLE_WEB_CLIENT_ID tanımlı değil; /api/auth/google 503 dönecek.");
    }
    const cleanup = () =>
      tokenService.cleanupExpired().catch((e) => console.error("Refresh token temizliği başarısız:", e.message));
    const purge = () =>
      userService
        .purgeDeactivated()
        .then((n) => n && console.log(`${n} süresi dolan hesap kalıcı olarak silindi.`))
        .catch((e) => console.error("Hesap silme işi başarısız:", e.message));
    const hourly = async () => {
      await cleanup();
      await purge();
    };
    await hourly();
    setInterval(hourly, 60 * 60 * 1000).unref();

    if (shuttingDown) return;
    server = app.listen(config.port, () => console.log(`Server ${config.port} portunda çalışıyor.`));
    // Slow-client (slowloris) protection; headersTimeout must stay below requestTimeout.
    server.headersTimeout = 15000;
    server.requestTimeout = 30000;
    server.keepAliveTimeout = 65000; // above typical proxy/tunnel idle timeouts to avoid spurious 502s
  } catch (err) {
    console.error("Başlatma hatası:", err);
    process.exit(1);
  }
})();
