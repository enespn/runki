const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const meController = require("../controllers/meController");

router.use(requireAuth);

router.get("/", meController.get);
router.delete("/", meController.remove);

module.exports = router;
