import React, { useState } from "react";
import { Link } from "react-router-dom";
import API from "../utils/api";
import ThemeToggle from "../components/ThemeToggle";
import "../styles/Login.css";
import "../styles/ForgotPassword.css";
import { FiMail, FiCheckCircle, FiTarget, FiArrowLeft, FiAlertCircle } from "react-icons/fi";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const res = await API.post("/auth/forgot-password", { email });
      // Security best practice: anti-enumeration generic message
      setMessage(res.data.msg || "If an account with this email exists, a password reset link has been sent.");
      setEmail("");
    } catch (err) {
      setError(err.response?.data?.msg || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <ThemeToggle className="theme-toggle-floating" />

      {/* Left Side (Branding & Info) */}
      <div className="login-left">
        <div className="left-content">
          <div className="login-logo">
            <FiTarget /> CareerPilot
          </div>

          <h1 className="login-heading">Account Security & Password Recovery</h1>

          <p className="login-subtitle">
            Don't worry! Enter your registered email address and we will send you a secure link to reset your password.
          </p>

          <div className="features-list">
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Cryptographically Secure Reset Links
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> 15-Minute Token Expiration
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Instant Password Recovery
            </div>
          </div>

          <img
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1000&auto=format&fit=crop"
            alt="Students collaborating"
            className="login-illustration"
          />
        </div>
      </div>

      {/* Right Side (Forgot Password Form) */}
      <div className="login-right">
        <div className="glass-card">
          <h2>Forgot Password?</h2>
          <p className="welcome-text">
            Enter your email to receive a password reset link.
          </p>

          {message && (
            <div className="alert-banner alert-success">
              <FiCheckCircle className="alert-icon" />
              <span>{message}</span>
            </div>
          )}

          {error && (
            <div className="alert-banner alert-error">
              <FiAlertCircle className="alert-icon" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <FiMail className="input-icon" />
              <input
                name="email"
                type="email"
                placeholder="Registered Email"
                className="input-field"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>

            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? "Sending Link..." : "Send Reset Link"}
            </button>
          </form>

          <div className="back-container">
            <Link to="/" className="back-to-login">
              <FiArrowLeft /> Back to Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ForgotPassword;
