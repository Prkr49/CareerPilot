import React, { useState } from "react";
import API from "../utils/api";
import "../styles/AddJob.css";
import { FiBriefcase, FiLink, FiFileText, FiTarget, FiPlus, FiArrowLeft } from "react-icons/fi";

function AddJob() {
  const [form, setForm] = useState({
    jobTitle: "",
    company: "",
    jobLink: "",
    notes: ""
  });

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await API.post("/jobs", form);
      alert("Job added successfully!");
      window.location.href = "/dashboard";
    } catch (error) {
      alert("Failed to add job");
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

        <form onSubmit={handleSubmit}>
          
          <div className="addjob-input-group">
            <FiBriefcase className="addjob-icon" />
            <input
              name="jobTitle"
              type="text"
              placeholder="Job Title"
              className="addjob-input"
              onChange={handleChange}
              required
            />
          </div>

          <div className="addjob-input-group">
            <FiBriefcase className="addjob-icon" />
            <input
              name="company"
              type="text"
              placeholder="Company"
              className="addjob-input"
              onChange={handleChange}
              required
            />
          </div>

          <div className="addjob-input-group">
            <FiLink className="addjob-icon" />
            <input
              name="jobLink"
              type="text"
              placeholder="Job Link"
              className="addjob-input"
              onChange={handleChange}
            />
          </div>

          <div className="addjob-input-group">
            <FiFileText className="addjob-icon" />
            <textarea
              name="notes"
              placeholder="Notes"
              className="addjob-input"
              onChange={handleChange}
            ></textarea>
          </div>

          <div className="addjob-actions">
            <button type="submit" className="btn-addjob-primary">
              <FiPlus /> Add Job
            </button>
            <button
              type="button"
              onClick={() => (window.location.href = "/dashboard")}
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
