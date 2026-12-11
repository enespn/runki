const geocodeService = require("../services/geocodeService");

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

exports.search = wrap(async (req, res) => {
  const data = await geocodeService.search(req.query.q, req.query.limit);
  res.json({ success: true, data });
});

exports.reverse = wrap(async (req, res) => {
  const data = await geocodeService.reverse(req.query.lat, req.query.lng);
  res.json({ success: true, data });
});
