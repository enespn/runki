const router = require("express").Router();
const requireCronSecret = require("../middlewares/requireCronSecret");
const internalController = require("../controllers/internalController");

router.post("/purge-deactivated", requireCronSecret, internalController.purgeDeactivated);

module.exports = router;
