import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import API from "../utils/api";
import ThemeToggle from "../components/ThemeToggle";
import "../styles/Login.css";
import {
  FiMail,
  FiLock,
  FiEye,
  FiEyeOff,
  FiTarget,
  FiAlertCircle,
  FiBriefcase,
  FiCpu,
  FiFileText,
  FiArrowRight,
  FiLoader,
  FiZap,
} from "react-icons/fi";

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [isUnverified, setIsUnverified] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsUnverified(false);
    setLoading(true);

    try {
      const res = await API.post("/auth/login", form);
      localStorage.setItem("token", res.data.token);
      navigate("/dashboard");
    } catch (err) {
      const data = err.response?.data || {};
      setError(data.message || data.msg || "Login failed");
      if (data.isUnverified) {
        setIsUnverified(true);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-wrapper">
      <ThemeToggle className="theme-toggle-floating" />

      {/* Left Side (Branding & Product Preview) */}
      <div className="login-left">
        <div className="login-grid-pattern" aria-hidden="true" />
        <div className="left-content">
          <div className="login-logo">
            <span className="login-logo-mark">
              <FiTarget />
            </span>
            <span>CareerPilot</span>
          </div>

          <div className="login-badge">
            <FiZap /> AI-Powered Career Workspace
          </div>

          <h1 className="login-heading">Launch Your Career with CareerPilot</h1>

          <p className="login-subtitle">
            Track job applications, master interviews with Google Gemini, and
            close skill gaps using RAG-powered resume analysis.
          </p>

          <div className="login-feature-cards">
            <div className="login-feature-card">
              <div className="login-feature-icon icon-indigo">
                <FiBriefcase />
              </div>
              <div>
                <strong>Application &amp; Stage Tracker</strong>
                <span>Organize roles from Applied to Offer alongside daily tasks.</span>
              </div>
            </div>

            <div className="login-feature-card">
              <div className="login-feature-icon icon-violet">
                <FiCpu />
              </div>
              <div>
                <strong>Multi-Session Gemini Coach</strong>
                <span>Persistent chats for interview prep, coding help, and roadmaps.</span>
              </div>
            </div>

            <div className="login-feature-card">
              <div className="login-feature-icon icon-cyan">
                <FiFileText />
              </div>
              <div>
                <strong>RAG Resume &amp; JD Analyzer</strong>
                <span>Semantic Atlas Vector Search pinpoints matches and skill gaps.</span>
              </div>
            </div>
          </div>

          <div className="login-metrics">
            <div className="login-metric">
              <strong>5 Stages</strong>
              <span>Pipeline tracking</span>
            </div>
            <div className="login-metric-divider" />
            <div className="login-metric">
              <strong>Gemini AI</strong>
              <span>Interview &amp; code prep</span>
            </div>
            <div className="login-metric-divider" />
            <div className="login-metric">
              <strong>Vector RAG</strong>
              <span>Skill-gap insights</span>
            </div>
          </div>
        </div>
      </div>

      {/* Right Side (Login Form) */}
      <div className="login-right">
        <div className="glass-card login-card">
          <div className="login-card-accent" aria-hidden="true" />

          <div className="login-card-header">
            <h2>Welcome back</h2>
            <p className="welcome-text">
              Sign in to continue tracking your career progress.
            </p>
          </div>

          {error && (
            <div className="alert-banner alert-error" style={{ marginBottom: "1.25rem" }}>
              <FiAlertCircle className="alert-icon" />
              <div>
                <span>{error}</span>
                {isUnverified && (
                  <div style={{ marginTop: "0.45rem" }}>
                    <Link
                      to={`/resend-verification?email=${encodeURIComponent(form.email)}`}
                      className="signup-link"
                      style={{ marginLeft: 0, textDecoration: "underline" }}
                    >
                      Resend Verification Email
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <div className="form-field">
              <label htmlFor="login-email" className="input-label">
                Email address
              </label>
              <div className="input-group">
                <FiMail className="input-icon" />
                <input
                  id="login-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="input-field"
                  value={form.email}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="form-field">
              <div className="label-row">
                <label htmlFor="login-password" className="input-label">
                  Password
                </label>
                <Link to="/forgot-password" className="forgot-password">
                  Forgot password?
                </Link>
              </div>
              <div className="input-group">
                <FiLock className="input-icon" />
                <input
                  id="login-password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  className="input-field input-field-password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  title={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <FiEyeOff /> : <FiEye />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? (
                <>
                  <FiLoader className="login-spinner" /> Logging in...
                </>
              ) : (
                <>
                  Login <FiArrowRight />
                </>
              )}
            </button>
          </form>

          <p className="signup-text">
            New to CareerPilot?{" "}
            <Link to="/signup" className="signup-link">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
