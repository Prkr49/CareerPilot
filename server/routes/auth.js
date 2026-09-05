const express = require("express");
const router = express.Router();
const rateLimiter = require("../middleware/rateLimiter");
const { 
  register, 
  login, 
  handleEmailVerification, 
  resendVerification, 
  forgotPassword, 
  resetPassword 
} = require("../controllers/authController");

// Rate limiters for authentication endpoints to prevent spam & brute-force attacks
const authRateLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 15, message: "Too many authentication requests from this IP. Please try again later." });
const resendRateLimiter = rateLimiter({ windowMs: 15 * 60 * 1000, maxRequests: 5, message: "Too many verification requests. Please wait a few minutes before trying again." });

/**
 * @route   POST /api/auth/register
 * @desc    Register user & send 24-hour verification token email
 * @access  Public
 */
router.post("/register", authRateLimiter, register);

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user & issue JWT only if account is verified
 * @access  Public
 */
router.post("/login", authRateLimiter, login);

/**
 * @route   GET /api/auth/verify-email/:token
 * @route   POST /api/auth/verify-email
 * @desc    Verify user email token & activate account
 * @access  Public
 */
router.get("/verify-email/:token", handleEmailVerification);
router.post("/verify-email", handleEmailVerification);

/**
 * @route   POST /api/auth/resend-verification
 * @desc    Resend verification email to unverified user
 * @access  Public
 */
router.post("/resend-verification", resendRateLimiter, resendVerification);

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Generate password reset token & send email link
 * @access  Public
 */
router.post("/forgot-password", forgotPassword);

/**
 * @route   POST /api/auth/reset-password/:token
 * @desc    Verify reset token & update user password
 * @access  Public
 */
router.post("/reset-password/:token", resetPassword);

module.exports = router;
