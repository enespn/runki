const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const validate = require("../middlewares/validate");
const { createPathSchema, updatePathSchema } = require("../validators/pathValidator");
const { createRunSchema, idParamSchema } = require("../validators/runValidator");
const pathController = require("../controllers/pathController");

const { pathCreateLimiter } = require("../middlewares/userRateLimiters");

router.use(requireAuth);

router.get("/", pathController.list);
router.post("/", pathCreateLimiter, validate(createPathSchema), pathController.create);
router.get("/:id", validate(idParamSchema, "params"), pathController.get);
router.patch("/:id", validate(idParamSchema, "params"), validate(updatePathSchema), pathController.update);
router.delete("/:id", validate(idParamSchema, "params"), pathController.remove);
router.get("/:id/runs", validate(idParamSchema, "params"), pathController.listRuns);
router.post(
  "/:id/runs",
  validate(idParamSchema, "params"),
  validate(createRunSchema),
  pathController.createRun
);

module.exports = router;
