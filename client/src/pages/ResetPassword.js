import React, { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import API from "../utils/api";
import "../styles/Login.css";
import "../styles/ForgotPassword.css";
import { FiLock, FiEye, FiEyeOff, FiCheckCircle, FiTarget, FiAlertCircle, FiArrowLeft } from "react-icons/fi";

function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    // Client-side validation
    if (password.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match. Please verify.");
      return;
    }

    setLoading(true);

    try {
      const res = await API.post(`/auth/reset-password/${token}`, { password });
      setMessage(res.data.msg || "Password updated successfully.");
      setIsSuccess(true);
      
      // Auto redirect to login after 2.5 seconds
      setTimeout(() => {
        navigate("/");
      }, 2500);

    } catch (err) {
      setError(err.response?.data?.msg || "Invalid or expired password reset link. Please request a new one.");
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

          <h1 className="login-heading">Set Your New Password</h1>

          <p className="login-subtitle">
            Choose a strong, memorable password to secure your CareerPilot account and resume tracking tools.
          </p>

          <div className="features-list">
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Industry Standard Bcrypt Hashing
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Single-Use Token Protection
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Instant Multi-Device Invalidation
            </div>
          </div>

          <img
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1000&auto=format&fit=crop"
            alt="Students collaborating"
            className="login-illustration"
          />
        </div>
      </div>

      {/* Right Side (Reset Password Form) */}
      <div className="login-right">
        <div className="glass-card">
          <h2>Create New Password</h2>
          <p className="welcome-text">
            Please enter and confirm your new password below.
          </p>

          {message && (
            <div className="alert-banner alert-success">
              <FiCheckCircle className="alert-icon" />
              <div>
                <strong>{message}</strong>
                <div style={{ marginTop: "4px", fontSize: "0.85rem" }}>
                  Redirecting to login page shortly...
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="alert-banner alert-error">
              <FiAlertCircle className="alert-icon" />
              <span>{error}</span>
            </div>
          )}

          {!isSuccess ? (
            <form onSubmit={handleSubmit}>
              <div className="input-group">
                <FiLock className="input-icon" />
                <input
                  type={showPassword ? "text" : "password"}
                  placeholder="New Password"
                  className="input-field"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>

              <div className="input-group">
                <FiLock className="input-icon" />
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm New Password"
                  className="input-field"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  title={showConfirmPassword ? "Hide password" : "Show password"}
                >
                  {showConfirmPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>

              <div className="password-requirements">
                <strong>Password Guidelines:</strong>
                <ul>
                  <li className={password.length >= 6 ? "valid" : ""}>
                    At least 6 characters long
                  </li>
                  <li className={password && password === confirmPassword ? "valid" : ""}>
                    Passwords match
                  </li>
                </ul>
              </div>

              <button type="submit" className="btn-login" disabled={loading}>
                {loading ? "Updating Password..." : "Reset Password"}
              </button>
            </form>
          ) : (
            <div className="back-container" style={{ marginTop: "1rem" }}>
              <Link to="/" className="btn-login" style={{ display: "inline-block", textDecoration: "none", textAlign: "center" }}>
                Go to Login Now
              </Link>
            </div>
          )}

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

export default ResetPassword;
