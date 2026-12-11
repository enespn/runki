const userService = require("../services/userService");

exports.purgeDeactivated = async (req, res) => {
  const purged = await userService.purgeDeactivated();
  res.json({ success: true, data: { purged } });
};
