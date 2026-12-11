const statsService = require("../services/statsService");

exports.get = async (req, res, next) => {
  try {
    const data = await statsService.getStats(req.userId, req.query.tz);
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};
