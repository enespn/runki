const express = require("express");
const helmet = require("helmet");
const authRoutes = require("./routes/authRoutes");
const meRoutes = require("./routes/meRoutes");
const pathRoutes = require("./routes/pathRoutes");
const geocodeRoutes = require("./routes/geocodeRoutes");
const statsRoutes = require("./routes/statsRoutes");
const runRoutes = require("./routes/runRoutes");
const accountDeletionRoutes = require("./routes/accountDeletionRoutes");
const internalRoutes = require("./routes/internalRoutes");
const pageRoutes = require("./routes/pageRoutes");
const healthController = require("./controllers/healthController");
const notFound = require("./middlewares/notFound");
const errorHandler = require("./middlewares/errorHandler");
const path = require("node:path");
const config = require("./config/env");
const requestLogger = require("./middlewares/requestLogger");

const app = express();

app.disable("x-powered-by");
// Only honoured when TRUST_PROXY is set (hop count / subnets). Never `true`.
if (config.trustProxy !== false) app.set("trust proxy", config.trustProxy);

app.use(helmet());
if (config.nodeEnv === "development") app.use(requestLogger);
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});
// Small JSON bodies only; compressed request bodies are not accepted (the mobile app does not send them).
app.use(express.json({ limit: "20kb", inflate: false }));

app.get("/", (req, res) => res.json({ message: "Backend çalışıyor." }));
app.use("/api/auth", authRoutes);
app.use("/api/me", meRoutes);
app.use("/api/paths", pathRoutes);
app.use("/api/geocode", geocodeRoutes);
app.use("/api/stats", statsRoutes);
app.use("/api/runs", runRoutes);
app.use("/api/account-deletion", accountDeletionRoutes);
app.get("/health", healthController.get);
app.use("/legal", express.static(path.join(__dirname, "..", "public", "legal"), { index: false, extensions: false }));
app.use("/internal", internalRoutes);
app.use(pageRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
