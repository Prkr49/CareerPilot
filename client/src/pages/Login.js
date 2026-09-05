import React, { useState } from "react";
import { Link } from "react-router-dom";
import API from "../utils/api";
import "../styles/Login.css";
import { FiMail, FiLock, FiEye, FiEyeOff, FiCheckCircle, FiTarget } from "react-icons/fi";

function Login() {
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
      window.location.href = "/dashboard";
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

      {/* Right Side (Login Form) */}
      <div className="login-right">
        <div className="glass-card">
          <h2>Login</h2>
          <p className="welcome-text">Please enter your details to sign in.</p>

          {error && (
            <div className="alert-banner alert-error" style={{ marginBottom: "1.5rem" }}>
              <FiCheckCircle className="alert-icon" />
              <div>
                <span>{error}</span>
                {isUnverified && (
                  <div style={{ marginTop: "0.5rem" }}>
                    <Link to={`/resend-verification?email=${encodeURIComponent(form.email)}`} className="signup-link" style={{ marginLeft: 0, textDecoration: "underline" }}>
                      Resend Verification Email
                    </Link>
                  </div>
                )}
              </div>
            </div>
          )}
          
          <form onSubmit={handleSubmit}>
            <div className="input-group">
              <FiMail className="input-icon" />
              <input
                name="email"
                type="email"
                placeholder="Email"
                className="input-field"
                onChange={handleChange}
                required
              />
            </div>
            
            <div className="input-group">
              <FiLock className="input-icon" />
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                placeholder="Password"
                className="input-field"
                onChange={handleChange}
                required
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

            <Link to="/forgot-password" className="forgot-password">
              Forgot Password?
            </Link>

            <button type="submit" className="btn-login" disabled={loading}>
              {loading ? "Logging in..." : "Login"}
            </button>
          </form>

          <p className="signup-text">
            Don't have an account?{" "}
            <a href="/signup" className="signup-link">
              Sign Up
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}

export default Login;
