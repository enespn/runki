const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const validate = require("../middlewares/validate");
const { statsQuerySchema } = require("../validators/statsValidator");
const statsController = require("../controllers/statsController");

router.get("/", requireAuth, validate(statsQuerySchema, "query"), statsController.get);

module.exports = router;
