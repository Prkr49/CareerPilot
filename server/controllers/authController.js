const User = require("../models/User");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const { sendEmail, sendVerificationEmail } = require("../services/brevoService");


/**
 * @route   POST /api/auth/register
 * @desc    Register user & send 24-hour verification token email
 * @access  Public
 */
exports.register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ msg: "Please provide all required fields" });
    }

    const cleanedEmail = email.toLowerCase().trim();

    // Check if user exists
    let user = await User.findOne({ email: cleanedEmail });

    if (user) {
      // If user exists and is already verified (or pre-existing user without isVerified field)
      if (user.isVerified !== false) {
        return res.status(400).json({ msg: "Email is already registered." });
      }

      // If user exists but is not verified: generate a new token and send a fresh verification email
      const rawToken = crypto.randomBytes(32).toString("hex");
      const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

      user.verificationToken = hashedToken;
      user.verificationTokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
      await user.save();

      const clientUrl = (process.env.CLIENT_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
      const verificationUrl = `${clientUrl}/verify-email/${rawToken}`;

      try {
        await sendVerificationEmail({
          email: user.email,
          name: user.name,
          verificationUrl,
        });
      } catch (emailErr) {
        console.warn("⚠️ SMTP Verification email delivery warning:", emailErr.message);
        console.log("=======================================================");
        console.log(`🔑 VERIFICATION LINK FOR ${user.email}:`);
        console.log(verificationUrl);
        console.log("=======================================================");
      }

      return res.status(200).json({
        msg: "This email is already registered but has not been verified. A new verification link has been sent to your email.",
        isUnverified: true,
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Generate 256-bit unhashed token for email link, store SHA-256 hashed version in DB
    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
    const verificationTokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours TTL

    // Create unverified user account
    user = new User({
      name,
      email: cleanedEmail,
      password: hashedPassword,
      isVerified: false,
      verificationToken: hashedToken,
      verificationTokenExpires,
    });

    await user.save();

    // Construct client verification URL using environment variables
    const clientUrl = (process.env.CLIENT_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
    const verificationUrl = `${clientUrl}/verify-email/${rawToken}`;

    // Send verification email
    try {
      await sendVerificationEmail({
        email: user.email,
        name: user.name,
        verificationUrl,
      });
    } catch (emailErr) {
      console.warn("⚠️ SMTP Verification email delivery warning:", emailErr.message);
      console.log("=======================================================");
      console.log(`🔑 VERIFICATION LINK FOR ${user.email}:`);
      console.log(verificationUrl);
      console.log("=======================================================");
    }

    res.status(201).json({
      msg: "Registration successful. A verification email has been sent to your registered email address. Please verify your email before logging in.",
    });
  } catch (error) {
    console.error("Registration Error:", error);
    res.status(500).json({ msg: "Server Error" });
  }
};

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user & issue JWT only if account is verified
 * @access  Public
 */
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ msg: "Please provide email and password" });
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ msg: "Invalid email or password" });
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ msg: "Invalid email or password" });
    }

    // Existing accounts created before this feature (where isVerified is undefined) are treated as verified
    if (user.isVerified === false) {
      return res.status(400).json({
        success: false,
        msg: "Please verify your email before logging in.",
        isUnverified: true,
      });
    }

    const token = jwt.sign(
      { id: user._id },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    res.json({
      msg: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
      },
    });

  } catch (error) {
    console.error("Login Error:", error);
    res.status(500).json({ msg: "Server Error" });
  }
};

/**
 * @route   GET /api/auth/verify-email/:token
 * @route   POST /api/auth/verify-email
 * @desc    Verify user email token & activate account
 * @access  Public
 */
exports.handleEmailVerification = async (req, res) => {
  try {
    const rawToken = req.params.token || req.body.token;

    if (!rawToken) {
      return res.status(400).json({ msg: "Invalid verification link.", invalid: true });
    }

    // Hash incoming token to match with stored SHA-256 hashed token
    const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

    const user = await User.findOne({ verificationToken: hashedToken });

    if (!user) {
      return res.status(400).json({ msg: "Invalid verification link.", invalid: true });
    }

    if (user.isVerified === true) {
      return res.json({ msg: "Your account is already verified.", alreadyVerified: true });
    }

    // Check token expiry (24 hours)
    if (user.verificationTokenExpires && user.verificationTokenExpires < Date.now()) {
      return res.status(400).json({
        msg: "Verification link has expired. Please request a new verification email.",
        isExpired: true,
      });
    }

    // Activate user account & delete verification token immediately
    user.isVerified = true;
    user.verificationToken = undefined;
    user.verificationTokenExpires = undefined;

    await user.save();

    res.json({
      success: true,
      msg: "Email verified successfully. You can now log in to CareerPilot.",
    });

  } catch (error) {
    console.error("Email Verification Error:", error);
    res.status(500).json({ msg: "Server Error" });
  }
};


/**
 * @route   POST /api/auth/resend-verification
 * @desc    Resend verification email to unverified user
 * @access  Public
 */
exports.resendVerification = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({ msg: "Please provide a valid email address" });
    }

    const cleanedEmail = email.toLowerCase().trim();
    const user = await User.findOne({ email: cleanedEmail });

    if (!user) {
      // Generic success message to prevent user enumeration
      return res.json({ msg: "If an unverified account with this email exists, a new verification link has been sent." });
    }

    if (user.isVerified !== false) {
      return res.json({ msg: "Your account is already verified.", alreadyVerified: true });
    }

    // Invalidate previous token and generate new 256-bit token & 24-hour expiry
    const rawToken = crypto.randomBytes(32).toString("hex");
    const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");

    user.verificationToken = hashedToken;
    user.verificationTokenExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    await user.save();

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
    const verificationUrl = `${clientUrl}/verify-email/${rawToken}`;

    try {
      await sendVerificationEmail({
        email: user.email,
        name: user.name,
        verificationUrl,
      });
    } catch (emailErr) {
      console.warn("⚠️ SMTP Verification resend warning:", emailErr.message);
      console.log("=======================================================");
      console.log(`🔑 RESENT VERIFICATION LINK FOR ${user.email}:`);
      console.log(verificationUrl);
      console.log("=======================================================");
    }

    res.json({ msg: "Verification email sent successfully." });

  } catch (error) {
    console.error("Resend Verification Error:", error);
    res.status(500).json({ msg: "Server Error" });
  }
};

/**
 * @route   POST /api/auth/forgot-password
 * @desc    Generate password reset token & send email link
 * @access  Public
 * 
 * Security Best Practices Implemented:
 * 1. Anti-Enumeration: Returns the same generic message whether the email exists or not.
 * 2. Cryptographic Randomness: Uses Node.js crypto.randomBytes(32) for unguessable tokens.
 * 3. Hashed Token Storage: Stores SHA-256 hashed token in MongoDB so a DB breach does not expose active tokens.
 * 4. Token Expiry: Enforces a strict 15-minute window for link validity.
 */
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!email || typeof email !== "string") {
      return res.status(400).json({ msg: "Please provide a valid email address" });
    }

    // Generic response returned regardless of user existence to prevent email harvesting
    const genericResponse = {
      msg: "If an account with this email exists, a password reset link has been sent."
    };

    const user = await User.findOne({ email: email.toLowerCase().trim() });

    if (!user) {
      // Do not expose whether user exists
      return res.json(genericResponse);
    }

    // 1. Generate high-entropy random token (unhashed version sent via email)
    const resetToken = crypto.randomBytes(32).toString("hex");

    // 2. Hash token using SHA-256 before storing in database
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    // 3. Set token and 15-minute expiration timestamp
    user.resetPasswordToken = hashedToken;
    user.resetPasswordExpire = Date.now() + 15 * 60 * 1000; // 15 minutes

    await user.save();

    // 4. Construct client reset URL using environment variable
    const clientUrl = (process.env.CLIENT_URL || "http://localhost:3000").trim().replace(/\/+$/, "");
    const resetUrl = `${clientUrl}/reset-password/${resetToken}`;

    // 5. Send email containing original unhashed token URL
    try {
      await sendEmail({
        email: user.email,
        name: user.name,
        subject: "CareerPilot - Password Reset Request",
        resetUrl,
      });

      return res.json(genericResponse);
    } catch (emailError) {
      console.warn("⚠️ SMTP Email delivery warning:", emailError.message);
      console.log("=======================================================");
      console.log(`🔑 PASSWORD RESET LINK FOR ${user.email}:`);
      console.log(resetUrl);
      console.log("=======================================================");

      // Always return generic success message to preserve anti-enumeration security
      // and allow testing via terminal reset link when SMTP credentials are not configured.
      return res.json(genericResponse);
    }

  } catch (error) {
    console.error("Forgot Password Error:", error);
    res.status(500).json({ msg: "Server Error" });
  }
};

/**
 * @route   POST /api/auth/reset-password/:token
 * @desc    Verify reset token & update user password
 * @access  Public
 * 
 * Security Best Practices Implemented:
 * 1. SHA-256 Hash Matching: Incoming raw token is hashed before querying DB.
 * 2. Expiry Enforcement: Rejects tokens where Date.now() > resetPasswordExpire.
 * 3. Password Validation: Enforces minimum strength (at least 6 chars).
 * 4. Bcrypt Hashing: Hashes new password before persisting to DB.
 * 5. Immediate Invalidation: Clears reset fields immediately upon successful password change.
 */
exports.resetPassword = async (req, res) => {
  try {
    const { password } = req.body;
    const { token } = req.params;

    if (!password || password.length < 6) {
      return res.status(400).json({ msg: "Password must be at least 6 characters long" });
    }

    // 1. Hash incoming token to compare with stored hashed token
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    // 2. Find user with matching token and valid (unexpired) expiration time
    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() }
    });

    if (!user) {
      return res.status(400).json({ msg: "Invalid or expired password reset token" });
    }

    // 3. Hash new password using bcrypt
    const salt = await bcrypt.genSalt(10);
    user.password = await bcrypt.hash(password, salt);

    // 4. Invalidate single-use token immediately
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;

    await user.save();

    res.json({ msg: "Password updated successfully" });

  } catch (error) {
    console.error("Reset Password Error:", error);
    res.status(500).json({ msg: "Server Error" });
  }
};
