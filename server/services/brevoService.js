const { BrevoClient } = require('@getbrevo/brevo');

// Lazily initialize Brevo client so missing env at require time doesn't lock it undefined
const getBrevoClient = () =>
  new BrevoClient({
    apiKey: process.env.BREVO_API_KEY,
  });

const escapeHtml = (value) =>
  String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

/**
 * Utility function to send emails using Brevo.
 * 
 * @param {Object} options - Email parameters
 * @param {string} options.email - Recipient email address
 * @param {string} options.subject - Email subject
 * @param {string} options.resetUrl - Password reset URL containing original unhashed token
 * @param {string} options.name - Recipient user name (optional)
 */
const sendEmail = async (options) => {
  const htmlTemplate = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password - CareerPilot</title>
    <style>
      body {
        font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        background-color: #f4f6f9;
        margin: 0;
        padding: 0;
        -webkit-font-smoothing: antialiased;
      }
      .email-container {
        max-width: 600px;
        margin: 40px auto;
        background: #ffffff;
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 10px 30px rgba(0,0,0,0.08);
        border: 1px solid #e2e8f0;
      }
      .email-header {
        background: linear-gradient(135deg, #1e3a8a, #7c3aed);
        padding: 32px 40px;
        text-align: center;
        color: #ffffff;
      }
      .brand-title {
        font-size: 28px;
        font-weight: 800;
        letter-spacing: -0.5px;
        margin: 0;
        display: inline-flex;
        align-items: center;
      }
      .email-body {
        padding: 40px;
        color: #334155;
        line-height: 1.6;
      }
      .email-body h2 {
        color: #0f172a;
        font-size: 22px;
        margin-top: 0;
        margin-bottom: 16px;
      }
      .email-body p {
        font-size: 15px;
        margin-bottom: 24px;
        color: #475569;
      }
      .btn-container {
        text-align: center;
        margin: 32px 0;
      }
      .reset-btn {
        background: linear-gradient(135deg, #4f46e5, #7c3aed);
        color: #ffffff !important;
        text-decoration: none;
        padding: 14px 32px;
        border-radius: 10px;
        font-weight: 700;
        font-size: 16px;
        display: inline-block;
        box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4);
      }
      .expiry-notice {
        background-color: #fef3c7;
        border-left: 4px solid #f59e0b;
        padding: 12px 16px;
        border-radius: 6px;
        font-size: 14px;
        color: #92400e;
        margin-bottom: 24px;
      }
      .security-note {
        font-size: 13px;
        color: #94a3b8;
        border-top: 1px solid #e2e8f0;
        padding-top: 20px;
        margin-top: 28px;
      }
      .email-footer {
        background-color: #f8fafc;
        padding: 20px 40px;
        text-align: center;
        font-size: 12px;
        color: #94a3b8;
        border-top: 1px solid #f1f5f9;
      }
    </style>
  </head>
  <body>
    <div class="email-container">
      <div class="email-header">
        <h1 class="brand-title">🎯 CareerPilot</h1>
      </div>
      <div class="email-body">
        <h2>Password Reset Request</h2>
        <p>Hello ${escapeHtml(options.name || "CareerPilot User")},</p>
        <p>We received a request to reset the password associated with your CareerPilot account. Click the button below to proceed with setting up a new password.</p>
        
        <div class="btn-container">
          <a href="${options.resetUrl}" class="reset-btn" target="_blank">Reset Password</a>
        </div>

        <div class="expiry-notice">
          <strong>⏱️ Time Sensitive:</strong> This password reset link will expire in <strong>15 minutes</strong> for your security.
        </div>

        <p style="font-size: 13px; color: #64748b;">If the button above does not work, copy and paste this link into your web browser:<br>
          <a href="${options.resetUrl}" style="color: #4f46e5; word-break: break-all;">${options.resetUrl}</a>
        </p>

        <div class="security-note">
          <strong>🔒 Security Note:</strong> If you did not request a password reset, you can safely ignore this email. Your password will remain unchanged and your account stays secure.
        </div>
      </div>
      <div class="email-footer">
        &copy; ${new Date().getFullYear()} CareerPilot. All rights reserved.<br>
        Accelerate your tech career with confidence.
      </div>
    </div>
  </body>
  </html>
  `;

  const fromEmail = process.env.FROM_EMAIL || 'auth.careerpilot@gmail.com';
  const toEmail = options.email;
  const subject = options.subject || "CareerPilot Password Reset";

  // Log in development console for easy testing/debugging
  if (process.env.NODE_ENV !== "production") {
    console.log(`[Email Utility] Password Reset Link generated for ${toEmail}: ${options.resetUrl}`);
  }

  try {
    const data = await getBrevoClient().transactionalEmails.sendTransacEmail({
      subject: subject,
      htmlContent: htmlTemplate,
      sender: { name: "CareerPilot Auth", email: fromEmail },
      to: [{ email: toEmail, name: options.name || "CareerPilot User" }]
    });
    return data;
  } catch (error) {
    const errorMsg = error.response && error.response.body 
      ? JSON.stringify(error.response.body) 
      : error.message;
    throw new Error(errorMsg);
  }
};

/**
 * Utility function to send verification email after signup.
 * 
 * @param {Object} options - Email parameters
 * @param {string} options.email - Recipient email address
 * @param {string} options.name - User full name
 * @param {string} options.verificationUrl - Full verification link URL
 */
const sendVerificationEmail = async (options) => {
  const htmlTemplate = `
  <!DOCTYPE html>
  <html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Verify Your CareerPilot Account</title>
    <style>
      body {
        font-family: 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
        background-color: #f4f6f9;
        margin: 0;
        padding: 0;
        -webkit-font-smoothing: antialiased;
      }
      .email-container {
        max-width: 600px;
        margin: 40px auto;
        background: #ffffff;
        border-radius: 16px;
        overflow: hidden;
        box-shadow: 0 10px 30px rgba(0,0,0,0.08);
        border: 1px solid #e2e8f0;
      }
      .email-header {
        background: linear-gradient(135deg, #1e3a8a, #7c3aed);
        padding: 32px 40px;
        text-align: center;
        color: #ffffff;
      }
      .brand-title {
        font-size: 28px;
        font-weight: 800;
        letter-spacing: -0.5px;
        margin: 0;
      }
      .email-body {
        padding: 40px;
        color: #334155;
        line-height: 1.6;
      }
      .email-body h2 {
        color: #0f172a;
        font-size: 22px;
        margin-top: 0;
        margin-bottom: 16px;
      }
      .email-body p {
        font-size: 15px;
        margin-bottom: 24px;
        color: #475569;
      }
      .btn-container {
        text-align: center;
        margin: 32px 0;
      }
      .verify-btn {
        background: linear-gradient(135deg, #4f46e5, #7c3aed);
        color: #ffffff !important;
        text-decoration: none;
        padding: 14px 32px;
        border-radius: 10px;
        font-weight: 700;
        font-size: 16px;
        display: inline-block;
        box-shadow: 0 4px 14px rgba(79, 70, 229, 0.4);
      }
      .expiry-notice {
        background-color: #e0f2fe;
        border-left: 4px solid #0284c7;
        padding: 12px 16px;
        border-radius: 6px;
        font-size: 14px;
        color: #0369a1;
        margin-bottom: 24px;
      }
      .security-note {
        font-size: 13px;
        color: #94a3b8;
        border-top: 1px solid #e2e8f0;
        padding-top: 20px;
        margin-top: 28px;
      }
      .email-footer {
        background-color: #f8fafc;
        padding: 20px 40px;
        text-align: center;
        font-size: 12px;
        color: #94a3b8;
        border-top: 1px solid #f1f5f9;
      }
    </style>
  </head>
  <body>
    <div class="email-container">
      <div class="email-header">
        <h1 class="brand-title">🎯 CareerPilot</h1>
      </div>
      <div class="email-body">
        <h2>Welcome to CareerPilot!</h2>
        <p>Hello <strong>${escapeHtml(options.name || "CareerPilot User")}</strong>,</p>
        <p>Thank you for signing up for CareerPilot. Please verify your email address by clicking the button below to activate your account and start managing your job search.</p>
        
        <div class="btn-container">
          <a href="${options.verificationUrl}" class="verify-btn" target="_blank">Verify Email</a>
        </div>

        <div class="expiry-notice">
          <strong>⏱️ Notice:</strong> This verification link will expire in <strong>24 hours</strong>.
        </div>

        <p style="font-size: 13px; color: #64748b;">If the button above does not work, copy and paste this link into your web browser:<br>
          <a href="${options.verificationUrl}" style="color: #4f46e5; word-break: break-all;">${options.verificationUrl}</a>
        </p>

        <div class="security-note">
          If you did not create a CareerPilot account, please ignore this email.
        </div>
      </div>
      <div class="email-footer">
        &copy; ${new Date().getFullYear()} CareerPilot. All rights reserved.<br>
        Accelerate your tech career with confidence.
      </div>
    </div>
  </body>
  </html>
  `;

  const fromEmail = process.env.FROM_EMAIL || 'auth.careerpilot@gmail.com';
  const toEmail = options.email;
  const subject = options.subject || "Verify Your CareerPilot Account";

  if (process.env.NODE_ENV !== "production") {
    console.log(`[Email Utility] Verification Link generated for ${toEmail}: ${options.verificationUrl}`);
  }

  try {
    const data = await getBrevoClient().transactionalEmails.sendTransacEmail({
      subject: subject,
      htmlContent: htmlTemplate,
      sender: { name: "CareerPilot Auth", email: fromEmail },
      to: [{ email: toEmail, name: options.name || "CareerPilot User" }]
    });
    return data;
  } catch (error) {
    const errorMsg = error.response && error.response.body 
      ? JSON.stringify(error.response.body) 
      : error.message;
    throw new Error(errorMsg);
  }
};

module.exports = {
  sendEmail,
  sendVerificationEmail,
};
