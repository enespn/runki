const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const validate = require("../middlewares/validate");
const { listRunsQuerySchema } = require("../validators/statsValidator");
const runController = require("../controllers/runController");

router.get("/", requireAuth, validate(listRunsQuerySchema, "query"), runController.list);

module.exports = router;
