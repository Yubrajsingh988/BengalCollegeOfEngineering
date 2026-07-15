// backend/src/modules/auth/routes/auth.routes.js

const express = require("express");

const {
  registerController,
  verifyRegistrationController,
  resendRegistrationOtpController
} = require("../controllers/register.controller");
const { loginController } = require("../controllers/login.controller");
const { logoutController } = require("../controllers/logout.controller");
const { refreshTokenController } = require("../controllers/refreshToken.controller");
const { changePasswordController } = require("../controllers/changePassword.controller");
const { resetPasswordController } = require("../controllers/resetPassword.controller");
const {
  forgotPasswordRequestController,
  forgotPasswordVerifyController
} = require("../controllers/forgotPassword.controller");
const {
  verifyEmailController,
  resendVerificationController
} = require("../controllers/verifyEmail.controller");

const {
  registerValidator,
  registrationOtpValidator
} = require("../validators/register.validator");
const { loginValidator } = require("../validators/login.validator");
const { changePasswordValidator } = require("../validators/changePassword.validator");
const { resetPasswordValidator } = require("../validators/resetPassword.validator");
const {
  forgotPasswordRequestValidator,
  forgotPasswordVerifyValidator
} = require("../validators/forgotPassword.validator");
const {
  verifyEmailValidator,
  resendVerificationValidator
} = require("../validators/verifyEmail.validator");

const authMiddleware = require("../../../shared/middlewares/auth.middleware");

const {
  loginLimiter,
  registerLimiter,
  passwordResetLimiter
} = require("../../../shared/security/rateLimiters");

const router = express.Router();

// ─────────────────────────────────────────
// Public Routes
// ─────────────────────────────────────────

router.post("/register", registerLimiter, registerValidator, registerController);
router.post(
  "/register/verify",
  passwordResetLimiter,
  registrationOtpValidator,
  verifyRegistrationController
);
router.post(
  "/register/resend",
  passwordResetLimiter,
  registrationOtpValidator,
  resendRegistrationOtpController
);
router.post("/login", loginLimiter, loginValidator, loginController);
router.post("/refresh", refreshTokenController);

// ── PHASE 1 — Forgot-password OTP flow ─────────────────────────────

router.post(
  "/forgot-password/request",
  passwordResetLimiter,
  forgotPasswordRequestValidator,
  forgotPasswordRequestController
);

router.post(
  "/forgot-password/verify",
  passwordResetLimiter,
  forgotPasswordVerifyValidator,
  forgotPasswordVerifyController
);

router.post(
  "/reset-password",
  passwordResetLimiter,
  resetPasswordValidator,
  resetPasswordController
);

// ── PHASE 2 — Email verification flow ──────────────────────────────
// register.service.js already fires the first OTP automatically at
// signup (best-effort). These two cover: confirming the code, and
// getting a fresh one. Reuses passwordResetLimiter — same OTP-abuse
// surface as Phase 1.

router.post(
  "/verify-email",
  passwordResetLimiter,
  verifyEmailValidator,
  verifyEmailController
);

router.post(
  "/resend-verification",
  passwordResetLimiter,
  resendVerificationValidator,
  resendVerificationController
);

// ─────────────────────────────────────────
// Protected Routes (JWT required)
// ─────────────────────────────────────────

router.post("/logout", authMiddleware, logoutController);

router.patch(
  "/change-password",
  authMiddleware,
  changePasswordValidator,
  changePasswordController
);

module.exports = router;
