const router = require("express").Router();
const requireAuth = require("../middlewares/requireAuth");
const validate = require("../middlewares/validate");
const { searchQuerySchema, reverseQuerySchema } = require("../validators/geocodeValidator");
const geocodeController = require("../controllers/geocodeController");

const { geocodeLimiter } = require("../middlewares/userRateLimiters");

router.use(requireAuth);
router.use(geocodeLimiter);

router.get("/search", validate(searchQuerySchema, "query"), geocodeController.search);
router.get("/reverse", validate(reverseQuerySchema, "query"), geocodeController.reverse);

module.exports = router;
