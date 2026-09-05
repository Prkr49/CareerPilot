import React, { useEffect, useState, useRef } from "react";
import { useParams, useSearchParams, useNavigate, Link } from "react-router-dom";
import API from "../utils/api";
import "../styles/Login.css";
import "../styles/ForgotPassword.css";
import { FiCheckCircle, FiAlertCircle, FiClock, FiTarget, FiArrowLeft, FiRefreshCw } from "react-icons/fi";

function VerifyEmail() {
  const { token: paramToken } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = paramToken || searchParams.get("token");
  const hasExecutedRef = useRef(false);

  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("verifying"); // 'verifying', 'success', 'expired', 'alreadyVerified', 'error'
  const [message, setMessage] = useState("");
  const [resendEmail, setResendEmail] = useState("");
  const [resendLoading, setResendLoading] = useState(false);
  const [resendMessage, setResendMessage] = useState("");

  useEffect(() => {
    if (hasExecutedRef.current) return;
    hasExecutedRef.current = true;

    if (!token) {
      setLoading(false);
      setStatus("error");
      setMessage("No verification token was provided in the link.");
      return;
    }

    const verifyToken = async () => {
      try {
        const res = await API.get(`/auth/verify-email/${token}`);

        if (res.data.alreadyVerified) {
          setStatus("alreadyVerified");
          setMessage(res.data.msg || "Your account has already been verified.");
        } else {
          setStatus("success");
          setMessage(res.data.msg || "Email verified successfully! You can now log in.");

          // Auto redirect to login after 3 seconds
          setTimeout(() => {
            navigate("/");
          }, 3500);
        }
      } catch (err) {
        const data = err.response?.data || {};
        if (data.isExpired) {
          setStatus("expired");
          setMessage(data.msg || "Verification link has expired. Please request a new verification link.");
        } else if (data.alreadyVerified) {
          setStatus("alreadyVerified");
          setMessage(data.msg || "Your account is already verified.");
        } else {
          setStatus("error");
          setMessage(data.msg || "Invalid or broken verification link.");
        }
      } finally {
        setLoading(false);
      }
    };

    verifyToken();
  }, [token, navigate]);

  const handleResend = async (e) => {
    e.preventDefault();
    if (!resendEmail) return;

    setResendLoading(true);
    setResendMessage("");

    try {
      const res = await API.post("/auth/resend-verification", { email: resendEmail });
      setResendMessage(res.data.msg || "A new verification email has been sent.");
    } catch (err) {
      setResendMessage(err.response?.data?.msg || "Failed to resend verification email. Please try again.");
    } finally {
      setResendLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      {/* Left Side (Branding) */}
      <div className="login-left">
        <div className="left-content">
          <div className="login-logo">
            <FiTarget /> CareerPilot
          </div>

          <h1 className="login-heading">Account Verification</h1>

          <p className="login-subtitle">
            Verifying your email ensures that your CareerPilot account remains secure and authorized.
          </p>

          <div className="features-list">
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Account Ownership Protection
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> 24-Hour Secure Token TTL
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Instant CareerPilot Access
            </div>
          </div>

          <img
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1000&auto=format&fit=crop"
            alt="Students collaborating"
            className="login-illustration"
          />
        </div>
      </div>

      {/* Right Side (Verification Status Card) */}
      <div className="login-right">
        <div className="glass-card" style={{ textAlign: "center" }}>
          {loading && (
            <div>
              <FiRefreshCw className="alert-icon" style={{ fontSize: "3rem", color: "#4f46e5", animation: "spin 1.5s linear infinite" }} />
              <h2 style={{ marginTop: "1rem" }}>Verifying Email...</h2>
              <p className="welcome-text">Please wait while we activate your CareerPilot account.</p>
            </div>
          )}

          {!loading && status === "success" && (
            <div>
              <FiCheckCircle style={{ fontSize: "3.5rem", color: "#10b981", marginBottom: "1rem" }} />
              <h2>Email Verified!</h2>
              <p className="welcome-text" style={{ color: "#059669", fontWeight: 600 }}>
                {message}
              </p>
              <p style={{ fontSize: "0.9rem", color: "#64748b", marginBottom: "2rem" }}>
                Redirecting you to the Login page in a few seconds...
              </p>
              <Link to="/" className="btn-login" style={{ display: "inline-block", textDecoration: "none" }}>
                Log In Now
              </Link>
            </div>
          )}

          {!loading && status === "alreadyVerified" && (
            <div>
              <FiCheckCircle style={{ fontSize: "3.5rem", color: "#3b82f6", marginBottom: "1rem" }} />
              <h2>Already Verified</h2>
              <p className="welcome-text">{message}</p>
              <Link to="/" className="btn-login" style={{ display: "inline-block", textDecoration: "none", marginTop: "1rem" }}>
                Go to Login
              </Link>
            </div>
          )}

          {!loading && status === "expired" && (
            <div>
              <FiClock style={{ fontSize: "3.5rem", color: "#f59e0b", marginBottom: "1rem" }} />
              <h2>Link Expired</h2>
              <div className="alert-banner alert-error" style={{ textAlign: "left" }}>
                <FiAlertCircle className="alert-icon" />
                <span>{message}</span>
              </div>

              <form onSubmit={handleResend} style={{ marginTop: "1.5rem" }}>
                <p style={{ fontSize: "0.9rem", color: "#475569", marginBottom: "1rem" }}>
                  Enter your email address to receive a fresh verification link:
                </p>
                <div className="input-group">
                  <input
                    type="email"
                    placeholder="Registered Email"
                    className="input-field"
                    value={resendEmail}
                    onChange={(e) => setResendEmail(e.target.value)}
                    required
                  />
                </div>
                {resendMessage && (
                  <div className="alert-banner alert-success" style={{ textAlign: "left", marginBottom: "1rem" }}>
                    <span>{resendMessage}</span>
                  </div>
                )}
                <button type="submit" className="btn-login" disabled={resendLoading}>
                  {resendLoading ? "Sending..." : "Resend Verification Email"}
                </button>
              </form>

              <div className="back-container">
                <Link to="/" className="back-to-login">
                  <FiArrowLeft /> Back to Login
                </Link>
              </div>
            </div>
          )}

          {!loading && status === "error" && (
            <div>
              <FiAlertCircle style={{ fontSize: "3.5rem", color: "#ef4444", marginBottom: "1rem" }} />
              <h2>Invalid Link</h2>
              <div className="alert-banner alert-error" style={{ textAlign: "left" }}>
                <FiAlertCircle className="alert-icon" />
                <span>{message}</span>
              </div>

              <div style={{ display: "flex", gap: "1rem", flexDirection: "column", marginTop: "1.5rem" }}>
                <Link to="/resend-verification" className="btn-login" style={{ textDecoration: "none" }}>
                  Request New Verification Link
                </Link>
                <Link to="/signup" className="back-to-login" style={{ justifyContent: "center" }}>
                  Create New Account
                </Link>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default VerifyEmail;
