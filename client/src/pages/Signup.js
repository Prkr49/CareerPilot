import React, { useState } from "react";
import { Link } from "react-router-dom";
import API from "../utils/api";
import ThemeToggle from "../components/ThemeToggle";
import "../styles/Signup.css";
import { FiUser, FiMail, FiLock, FiEye, FiEyeOff, FiCheckCircle, FiTarget } from "react-icons/fi";

function Signup() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: ""
  });
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const calculatePasswordStrength = (password) => {
    if (!password) return { label: "", class: "" };
    let score = 0;
    if (password.length > 5) score += 1;
    if (password.length > 8) score += 1;
    if (/[A-Z]/.test(password)) score += 1;
    if (/[0-9]/.test(password)) score += 1;
    if (/[^A-Za-z0-9]/.test(password)) score += 1;

    if (score <= 1) return { label: "Weak", class: "strength-weak" };
    if (score === 2 || score === 3) return { label: "Fair", class: "strength-fair" };
    if (score === 4) return { label: "Good", class: "strength-good" };
    return { label: "Strong", class: "strength-strong" };
  };

  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [isUnverified, setIsUnverified] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const strength = calculatePasswordStrength(form.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setIsUnverified(false);

    if (form.password !== confirmPassword) {
      setError("Passwords do not match. Please check and try again.");
      return;
    }

    setLoading(true);

    try {
      const res = await API.post("/auth/register", form);
      setMessage(res.data.msg || "Registration successful. Please check your email to verify your account.");
      setRegisteredEmail(form.email);
      if (res.data.isUnverified) {
        setIsUnverified(true);
      }
    } catch (err) {
      const data = err.response?.data || {};
      setError(data.msg || "Error while signing up");
      if (data.isUnverified) {
        setIsUnverified(true);
        setRegisteredEmail(form.email);
      }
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
          
          <h1 className="login-heading">Launch Your Career with CareerPilot</h1>
          
          <p className="login-subtitle">
            Track jobs, prepare for interviews, analyze resumes, and achieve your dream career with CareerPilot.
          </p>
          
          <div className="features-list">
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> AI Career Assistant
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Resume Analyzer
            </div>
            <div className="feature-item">
              <FiCheckCircle className="feature-icon" /> Job Application Tracker
            </div>
          </div>
          
          <img 
            src="https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=1000&auto=format&fit=crop" 
            alt="Students collaborating" 
            className="login-illustration"
          />
        </div>
      </div>

      {/* Right Side (Signup Form) */}
      <div className="login-right">
        <div className="glass-card" style={{ padding: '2.5rem 3rem' }}>
          <h2>Create Account</h2>
          <p className="welcome-text">Sign up to get started.</p>

          {message && (
            <div className="alert-banner alert-success" style={{ marginBottom: "1.5rem" }}>
              <FiCheckCircle className="alert-icon" />
              <div>
                <strong>{message}</strong>
                <div style={{ marginTop: "0.5rem" }}>
                  <Link to="/" className="signup-link" style={{ marginLeft: 0, textDecoration: "underline" }}>
                    Go to Login
                  </Link>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="alert-banner alert-error" style={{ marginBottom: "1.5rem" }}>
              <FiCheckCircle className="alert-icon" />
              <div>
                <span>{error}</span>
                {isUnverified && (
                  <div style={{ marginTop: "0.5rem" }}>
                    <Link to={`/resend-verification?email=${encodeURIComponent(registeredEmail)}`} className="signup-link" style={{ marginLeft: 0, textDecoration: "underline" }}>
                      Resend Verification Email
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}

          {!message && (
            <form onSubmit={handleSubmit}>
              
              <div className="input-group">
                <FiUser className="input-icon" />
                <input
                  name="name"
                  type="text"
                  placeholder="Full Name"
                  className="input-field"
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
              
              <div className="input-group">
                <FiMail className="input-icon" />
                <input
                  name="email"
                  type="email"
                  placeholder="Email Address"
                  className="input-field"
                  onChange={handleChange}
                  required
                  disabled={loading}
                />
              </div>
              
              <div className="input-group" style={{ marginBottom: form.password ? '0.5rem' : '1.5rem' }}>
                <FiLock className="input-icon" />
                <input
                  name="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Password"
                  className="input-field"
                  onChange={handleChange}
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

              {/* Password Strength Meter */}
              {form.password && (
                <div className={`password-strength-container ${strength.class}`}>
                  <div className="password-strength-bars">
                    <div className="strength-bar bar-1"></div>
                    <div className="strength-bar bar-2"></div>
                    <div className="strength-bar bar-3"></div>
                    <div className="strength-bar bar-4"></div>
                  </div>
                  <span className="password-strength-text">{strength.label}</span>
                </div>
              )}
              
              <div className="input-group">
                <FiLock className="input-icon" />
                <input
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  placeholder="Confirm Password"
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

              <button type="submit" className="btn-signup" style={{ marginTop: '0.5rem' }} disabled={loading}>
                {loading ? "Signing up..." : "Sign Up"}
              </button>
            </form>
          )}

          <p className="signup-text">
            Already have an account?{" "}
            <Link to="/" className="signup-link">
              Login
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Signup;
