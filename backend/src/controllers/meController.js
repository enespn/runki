const userService = require("../services/userService");
const { toUserDto } = require("../utils/serializers");

const wrap = (fn) => async (req, res, next) => {
  try {
    await fn(req, res);
  } catch (err) {
    next(err);
  }
};

exports.get = wrap(async (req, res) => {
  const user = await userService.getById(req.userId);
  res.json({ success: true, data: toUserDto(user) });
});

exports.remove = wrap(async (req, res) => {
  const deletion_scheduled_at = await userService.deleteAccount(req.userId);
  res.json({ success: true, data: { deletion_scheduled_at } });
});
