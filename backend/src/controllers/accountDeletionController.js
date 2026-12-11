const accountDeletionService = require("../services/accountDeletionService");

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

exports.request = wrap(async (req, res) => {
  await accountDeletionService.requestCode(req.body);
  res.json({ success: true, data: null });
});

exports.confirm = wrap(async (req, res) => {
  res.json({ success: true, data: await accountDeletionService.confirm(req.body) });
});
