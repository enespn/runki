const router = require("express").Router();
const validate = require("../middlewares/validate");
const authRateLimiter = require("../middlewares/authRateLimiter");
const v = require("../validators/authValidator");
const controller = require("../controllers/accountDeletionController");

router.post("/request", authRateLimiter, validate(v.emailOnlySchema), controller.request);
router.post("/confirm", authRateLimiter, validate(v.accountDeletionConfirmSchema), controller.confirm);

module.exports = router;
