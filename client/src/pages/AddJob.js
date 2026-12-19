import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import API from "../utils/api";
import "../styles/AddJob.css";
import { FiBriefcase, FiLink, FiFileText, FiTarget, FiPlus, FiArrowLeft, FiAlertCircle } from "react-icons/fi";

function AddJob() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    jobTitle: "",
    company: "",
    jobLink: "",
    status: "applied",
    notes: ""
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/");
    }
  }, [navigate]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await API.post("/jobs", form);
      navigate("/dashboard");
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/");
        return;
      }
      setError(err.response?.data?.msg || "Failed to add job. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="addjob-wrapper">
      <div className="addjob-card">
        
        <div className="addjob-header">
          <div className="addjob-logo">
            <FiTarget /> CareerPilot
          </div>
          <h2>Add New Job Application</h2>
          <p>Keep track of every opportunity and never miss your dream job.</p>
        </div>

        {error && (
          <div className="alert-banner alert-error" style={{ marginBottom: "1rem" }}>
            <FiAlertCircle className="alert-icon" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          
          <div className="addjob-input-group">
            <FiBriefcase className="addjob-icon" />
            <input
              name="jobTitle"
              type="text"
              placeholder="Job Title"
              className="addjob-input"
              value={form.jobTitle}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="addjob-input-group">
            <FiBriefcase className="addjob-icon" />
            <input
              name="company"
              type="text"
              placeholder="Company"
              className="addjob-input"
              value={form.company}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className="addjob-input-group">
            <FiLink className="addjob-icon" />
            <input
              name="jobLink"
              type="url"
              placeholder="Job Link (https://...)"
              className="addjob-input"
              value={form.jobLink}
              onChange={handleChange}
              disabled={loading}
            />
          </div>

          <div className="addjob-input-group">
            <FiTarget className="addjob-icon" />
            <select
              name="status"
              className="addjob-input"
              value={form.status}
              onChange={handleChange}
              disabled={loading}
            >
              <option value="applied">Applied</option>
              <option value="screening">Screening</option>
              <option value="interview">Interview</option>
              <option value="offer">Offer</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div className="addjob-input-group">
            <FiFileText className="addjob-icon" />
            <textarea
              name="notes"
              placeholder="Notes (referral, interview date, salary range...)"
              className="addjob-input"
              value={form.notes}
              onChange={handleChange}
              disabled={loading}
            ></textarea>
          </div>

          <div className="addjob-actions">
            <button type="submit" className="btn-addjob-primary" disabled={loading}>
              <FiPlus /> {loading ? "Adding..." : "Add Job"}
            </button>
            <button
              type="button"
              onClick={() => navigate("/dashboard")}
              className="btn-addjob-secondary"
            >
              <FiArrowLeft /> Back to Dashboard
            </button>
          </div>
          
        </form>
      </div>
    </div>
  );
}

export default AddJob;
