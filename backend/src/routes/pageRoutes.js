const router = require("express").Router();
const pageController = require("../controllers/pageController");

router.get("/privacy", pageController.privacyEn);
router.get("/privacy/tr", pageController.privacyTr);
router.get("/account-deletion", pageController.accountDeletion);

module.exports = router;
