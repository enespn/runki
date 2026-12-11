const router = require("express").Router();
const validate = require("../middlewares/validate");
const authRateLimiter = require("../middlewares/authRateLimiter");
const refreshRateLimiter = require("../middlewares/refreshRateLimiter");
const v = require("../validators/authValidator");
const authController = require("../controllers/authController");

// Token refresh/logout have their own, higher limit; everything else shares the strict per-IP auth limit.
router.post("/refresh", refreshRateLimiter, validate(v.refreshTokenSchema), authController.refresh);
router.post("/logout", refreshRateLimiter, validate(v.refreshTokenSchema), authController.logout);

router.post("/google", authRateLimiter, validate(v.googleLoginSchema), authController.google);
router.post("/register", authRateLimiter, validate(v.registerSchema), authController.register);
router.post("/register/verify", authRateLimiter, validate(v.verifyRegistrationSchema), authController.verifyRegistration);
router.post("/register/resend", authRateLimiter, validate(v.emailOnlySchema), authController.resendVerification);
router.post("/login", authRateLimiter, validate(v.loginSchema), authController.login);
router.post("/password/forgot", authRateLimiter, validate(v.emailOnlySchema), authController.forgotPassword);
router.post("/password/reset", authRateLimiter, validate(v.resetPasswordSchema), authController.resetPassword);

module.exports = router;
