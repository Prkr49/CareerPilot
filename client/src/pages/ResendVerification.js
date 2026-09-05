import React, { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import API from "../utils/api";
import "../styles/Login.css";
import "../styles/ForgotPassword.css";
import { FiMail, FiCheckCircle, FiTarget, FiArrowLeft, FiAlertCircle } from "react-icons/fi";

function ResendVerification() {
  const [searchParams] = useSearchParams();
  const defaultEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(defaultEmail);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (!email) {
      setError("Please enter your registered email address.");
      return;
    }

    setLoading(true);

    try {
      const res = await API.post("/auth/resend-verification", { email });
      setMessage(res.data.msg || "Verification email sent successfully.");
      setEmail("");
    } catch (err) {
      setError(err.response?.data?.msg || "An error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      {/* Left Side (Branding & Info) */}
      <div className="login-left">
        <div className="left-content">
          <div className="login-logo">
            <FiTarget /> CareerPilot
          </div>

          <h1 className="login-heading">Resend Email Verification</h1>

          <p className="login-subtitle">
            Didn't receive your verification email or link expired? Request a new verification link to activate your CareerPilot account.
          </p>

          <div className="features-list">
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Fresh 24-Hour Verification Link
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Invalidates Previous Tokens
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Instant Activation
            </div>
          </div>

          <img
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1000&auto=format&fit=crop"
            alt="Students collaborating"
            className="login-illustration"
          />
        </div>
      </div>

      {/* Right Side (Resend Form) */}
      <div className="login-right">
        <div className="glass-card">
          <h2>Resend Verification Email</h2>
          <p className="welcome-text">
            Enter your registered email address below.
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
              {loading ? "Sending..." : "Resend Verification Email"}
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

export default ResendVerification;
