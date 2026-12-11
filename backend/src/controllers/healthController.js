const { sequelize } = require("../models");

exports.get = async (req, res) => {
  try {
    await sequelize.query("SELECT 1");
    res.set("Cache-Control", "no-store").json({ success: true, data: { status: "ok" } });
  } catch {
    res.status(503).set("Cache-Control", "no-store").json({ success: false, message: "Database unavailable." });
  }
};
