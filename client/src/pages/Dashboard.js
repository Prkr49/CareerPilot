/* eslint-disable jsx-a11y/anchor-is-valid */
import React, { useCallback, useEffect, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import API from "../utils/api";
import "../styles/Dashboard.css";
import { 
  FiBriefcase, FiCpu, FiFileText, FiTrendingUp,
  FiTarget, FiGithub, FiLinkedin, FiMail, FiMessageCircle,
  FiCheckSquare, FiPlus, FiTrash2, FiExternalLink, FiAlertCircle
} from "react-icons/fi";
import { 
  MdSchool, MdPersonOutline, MdGroup, MdWorkOutline 
} from "react-icons/md";

const STAGE_FILTERS = ["all", "applied", "screening", "interview", "offer", "rejected"];

function Dashboard() {
  const [jobs, setJobs] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [stageFilter, setStageFilter] = useState("all");
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDescription, setTaskDescription] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleAuthError = useCallback(
    (err) => {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/");
        return true;
      }
      return false;
    },
    [navigate]
  );

  const fetchJobs = useCallback(async () => {
    try {
      const res = await API.get("/jobs");
      setJobs(res.data);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError("Failed to load job applications.");
      }
    }
  }, [handleAuthError]);

  const fetchTasks = useCallback(async () => {
    try {
      const res = await API.get("/tasks");
      setTasks(res.data);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError("Failed to load career tasks.");
      }
    }
  }, [handleAuthError]);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/");
      return;
    }
    fetchJobs();
    fetchTasks();
  }, [navigate, fetchJobs, fetchTasks]);

  const handleAddTask = async (e) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    setError("");
    try {
      const res = await API.post("/tasks", {
        title: taskTitle.trim(),
        description: taskDescription.trim(),
      });
      setTasks((prev) => [res.data, ...prev]);
      setTaskTitle("");
      setTaskDescription("");
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err.response?.data?.msg || "Failed to add task.");
      }
    }
  };

  const handleToggleTask = async (task) => {
    setError("");
    try {
      const res = await API.put(`/tasks/${task._id}`, {
        completed: !task.completed,
      });
      setTasks((prev) =>
        prev.map((item) => (item._id === task._id ? res.data : item))
      );
    } catch (err) {
      if (!handleAuthError(err)) {
        setError("Failed to update task.");
      }
    }
  };

  const handleDeleteTask = async (taskId) => {
    setError("");
    try {
      await API.delete(`/tasks/${taskId}`);
      setTasks((prev) => prev.filter((item) => item._id !== taskId));
    } catch (err) {
      if (!handleAuthError(err)) {
        setError("Failed to delete task.");
      }
    }
  };

  const filteredJobs =
    stageFilter === "all"
      ? jobs
      : jobs.filter((job) => job.status === stageFilter);

  // Stats calculation
  const totalApplications = jobs.length;
  const interviewsScheduled = jobs.filter(j => j.status === 'interview').length;
  const offersReceived = jobs.filter(j => j.status === 'offer').length;
  const completedTasks = tasks.filter(t => t.completed).length;
  const successRate = totalApplications > 0 ? Math.round((offersReceived / totalApplications) * 100) : 0;

  return (
    <div className="dashboard-wrapper">
      {/* Navbar */}
      <nav className="dashboard-nav">
        <div className="nav-brand">
          <FiTarget /> CareerPilot
        </div>
        <div className="nav-actions">
          <button onClick={() => navigate("/career-ai")} className="btn-primary">
            <FiCpu /> AI Assistant
          </button>
          <button onClick={() => navigate("/resume-analyzer")} className="btn-outline">
            <FiFileText /> Resume Analyzer
          </button>
          <button onClick={() => navigate("/resume-chat")} className="btn-outline">
            <FiMessageCircle /> Skill Gap Chat
          </button>
          <button onClick={() => navigate("/add-job")} className="btn-outline">
            <FiBriefcase /> Add Job
          </button>
          <button
            onClick={() => {
              localStorage.removeItem("token");
              navigate("/");
            }}
            className="btn-danger"
          >
            Logout
          </button>
        </div>
      </nav>

      {error && (
        <div className="dashboard-error-banner">
          <FiAlertCircle /> <span>{error}</span>
        </div>
      )}

      {/* Hero Section */}
      <section className="dashboard-hero">
        <div className="hero-content">
          <h1 className="hero-title">Track Your Career Journey with <span>CareerPilot</span></h1>
          <p className="hero-subtitle">
            CareerPilot helps students organize placements, internships, job applications, 
            and interviews using advanced AI assistance.
          </p>
          <div className="hero-actions">
            <button className="btn-primary hero-btn-large" onClick={() => navigate("/add-job")}>
              Get Started
            </button>
            <button className="btn-outline hero-btn-large" onClick={() => navigate("/career-ai")}>
              <FiCpu /> Open AI Assistant
            </button>
          </div>
        </div>
      </section>

      {/* Feature Cards Section */}
      <section className="section-container">
        <h2 className="section-title">Supercharge Your Job Search</h2>
        <div className="features-grid">
          <div
            className="feature-card"
            onClick={() => document.getElementById("applications-section")?.scrollIntoView({ behavior: "smooth" })}
            style={{ cursor: "pointer" }}
          >
            <div className="feature-icon-wrapper icon-blue"><FiBriefcase /></div>
            <h3>Job Tracking</h3>
            <p>Keep track of all applications, from applied to offer.</p>
          </div>
          <div
            className="feature-card"
            onClick={() => navigate("/career-ai")}
            style={{ cursor: "pointer" }}
          >
            <div className="feature-icon-wrapper icon-purple"><FiCpu /></div>
            <h3>AI Career Assistant</h3>
            <p>Interview preparation, coding help, resume guidance, and career mentorship.</p>
          </div>
          <div
            className="feature-card"
            onClick={() => navigate("/resume-analyzer")}
            style={{ cursor: "pointer" }}
          >
            <div className="feature-icon-wrapper icon-pink"><FiFileText /></div>
            <h3>Resume Analyzer</h3>
            <p>AI-powered ATS score and resume improvement suggestions.</p>
          </div>
          <div
            className="feature-card"
            onClick={() => navigate("/resume-chat")}
            style={{ cursor: "pointer" }}
          >
            <div className="feature-icon-wrapper icon-purple"><FiMessageCircle /></div>
            <h3>Skill Gap Chat</h3>
            <p>Upload your resume and a job description, then chat about the missing skills.</p>
          </div>
          <div
            className="feature-card"
            onClick={() => document.getElementById("tasks-section")?.scrollIntoView({ behavior: "smooth" })}
            style={{ cursor: "pointer" }}
          >
            <div className="feature-icon-wrapper icon-green"><FiCheckSquare /></div>
            <h3>Career Tasks</h3>
            <p>Stay on top of daily prep goals, deadlines, and interview follow-ups.</p>
          </div>
          <div
            className="feature-card"
            onClick={() => document.getElementById("stats-section")?.scrollIntoView({ behavior: "smooth" })}
            style={{ cursor: "pointer" }}
          >
            <div className="feature-icon-wrapper icon-green"><FiTrendingUp /></div>
            <h3>Progress Analytics</h3>
            <p>Monitor placement progress, interview performance, and application success.</p>
          </div>
        </div>
      </section>

      {/* Job List / Tracking Section */}
      <section
        id="applications-section"
        className="section-container"
        style={{ background: "white", borderRadius: "24px" }}
      >
        <h2 className="section-title">Your Job Applications</h2>

        {jobs.length > 0 && (
          <div className="stage-filters">
            {STAGE_FILTERS.map((stage) => (
              <button
                key={stage}
                type="button"
                className={`stage-chip ${stageFilter === stage ? "active" : ""}`}
                onClick={() => setStageFilter(stage)}
              >
                {stage === "all"
                  ? `All (${jobs.length})`
                  : `${stage.charAt(0).toUpperCase() + stage.slice(1)} (${jobs.filter((j) => j.status === stage).length})`}
              </button>
            ))}
          </div>
        )}
        
        {filteredJobs.length === 0 ? (
          <div className="no-jobs">
            <p>
              {jobs.length === 0
                ? "You haven't added any job applications yet."
                : `No applications in "${stageFilter}" stage.`}
            </p>
            {jobs.length === 0 && (
              <button className="btn-primary" style={{ margin: "1.5rem auto 0" }} onClick={() => navigate("/add-job")}>
                Add Your First Job
              </button>
            )}
          </div>
        ) : (
          <div className="jobs-grid">
            {filteredJobs.map((job) => (
              <div key={job._id} className="job-card">
                <h3>{job.jobTitle}</h3>
                <div className="job-company"><FiBriefcase /> {job.company}</div>
                {job.notes && <p className="job-notes">{job.notes}</p>}
                {job.jobLink && (
                  <a
                    href={job.jobLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="job-link"
                  >
                    <FiExternalLink /> View Job Posting
                  </a>
                )}
                
                <div className="job-status-row">
                  <select
                    className="job-status-select"
                    value={job.status}
                    onChange={async (e) => {
                      try {
                        await API.put(`/jobs/${job._id}`, { status: e.target.value });
                        fetchJobs();
                      } catch (err) {
                        if (!handleAuthError(err)) {
                          setError("Failed to update application status.");
                        }
                      }
                    }}
                  >
                    <option value="applied">Applied</option>
                    <option value="screening">Screening</option>
                    <option value="interview">Interview</option>
                    <option value="offer">Offer</option>
                    <option value="rejected">Rejected</option>
                  </select>
                  
                  <button
                    className="job-delete-btn"
                    onClick={async () => {
                      try {
                        await API.delete(`/jobs/${job._id}`);
                        fetchJobs();
                      } catch (err) {
                        if (!handleAuthError(err)) {
                          setError("Failed to delete job application.");
                        }
                      }
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Daily Career Tasks Section */}
      <section id="tasks-section" className="section-container">
        <h2 className="section-title">Career Tasks &amp; Prep Goals</h2>
        <div className="tasks-panel">
          <form className="task-form" onSubmit={handleAddTask}>
            <input
              type="text"
              placeholder="Add a career task (e.g., Practice 3 graph DSA problems)"
              className="task-input"
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              required
            />
            <input
              type="text"
              placeholder="Notes (optional)"
              className="task-input task-input-notes"
              value={taskDescription}
              onChange={(e) => setTaskDescription(e.target.value)}
            />
            <button type="submit" className="btn-primary">
              <FiPlus /> Add Task
            </button>
          </form>

          {tasks.length === 0 ? (
            <div className="no-jobs" style={{ marginTop: "1rem" }}>
              <p>No career tasks yet. Add your first interview prep or application goal above.</p>
            </div>
          ) : (
            <div className="tasks-list">
              {tasks.map((task) => (
                <div
                  key={task._id}
                  className={`task-item ${task.completed ? "completed" : ""}`}
                >
                  <label className="task-checkbox-row">
                    <input
                      type="checkbox"
                      checked={Boolean(task.completed)}
                      onChange={() => handleToggleTask(task)}
                    />
                    <div className="task-text">
                      <strong>{task.title}</strong>
                      {task.description && <span>{task.description}</span>}
                    </div>
                  </label>
                  <button
                    type="button"
                    className="task-delete-btn"
                    title="Delete task"
                    onClick={() => handleDeleteTask(task._id)}
                  >
                    <FiTrash2 />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Statistics Section */}
      <section id="stats-section" className="stats-section">
        <h2 className="section-title" style={{ color: "white" }}>Your Career Stats</h2>
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-value">{totalApplications}</div>
            <div className="stat-label">Total Applications</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{interviewsScheduled}</div>
            <div className="stat-label">Interviews Scheduled</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{offersReceived}</div>
            <div className="stat-label">Offers Received</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{completedTasks}/{tasks.length}</div>
            <div className="stat-label">Tasks Completed</div>
          </div>
          <div className="stat-card">
            <div className="stat-value">{successRate}%</div>
            <div className="stat-label">Success Rate</div>
          </div>
        </div>
      </section>

      {/* How it Works */}
      <section className="section-container">
        <h2 className="section-title">How CareerPilot Works</h2>
        <div className="steps-grid">
          <div className="step-card">
            <div className="step-number">1</div>
            <h4>Add Job Applications</h4>
          </div>
          <div className="step-card">
            <div className="step-number">2</div>
            <h4>Track Application Status</h4>
          </div>
          <div className="step-card">
            <div className="step-number">3</div>
            <h4>Ask CareerPilot AI</h4>
          </div>
          <div className="step-card">
            <div className="step-number">4</div>
            <h4>Achieve Your Career Goals</h4>
          </div>
        </div>
      </section>

      {/* Who Can Use */}
      <section className="section-container" style={{ background: '#f1f5f9', borderRadius: '24px' }}>
        <h2 className="section-title">Who Can Use CareerPilot?</h2>
        <div className="demographics-grid">
          <div className="demo-card">
            <MdSchool className="demo-icon" />
            <h4>College Students</h4>
          </div>
          <div className="demo-card">
            <MdPersonOutline className="demo-icon" />
            <h4>Fresh Graduates</h4>
          </div>
          <div className="demo-card">
            <MdGroup className="demo-icon" />
            <h4>Placement Cell Coordinators</h4>
          </div>
          <div className="demo-card">
            <MdWorkOutline className="demo-icon" />
            <h4>Job Seekers</h4>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="section-container">
        <h2 className="section-title">Loved by Students</h2>
        <div className="testimonials-grid">
          <div className="testimonial-card">
            <p className="testimonial-text">"CareerPilot AI helped me ace my technical round at a top product company. The personalized coding tips were a game changer."</p>
            <div className="testimonial-author">
              <div className="testimonial-avatar">A</div>
              <div className="testimonial-info">
                <h4>Aditi Sharma</h4>
                <p>Placed at Google</p>
              </div>
            </div>
          </div>
          <div className="testimonial-card">
            <p className="testimonial-text">"Tracking 50+ applications used to be a nightmare. CareerPilot keeps everything organized in one beautiful dashboard."</p>
            <div className="testimonial-author">
              <div className="testimonial-avatar">R</div>
              <div className="testimonial-info">
                <h4>Rahul Patel</h4>
                <p>Software Engineer</p>
              </div>
            </div>
          </div>
          <div className="testimonial-card">
            <p className="testimonial-text">"The ATS resume analyzer improved my callback rate by 40%. Best career investment I made in my final year."</p>
            <div className="testimonial-author">
              <div className="testimonial-avatar">S</div>
              <div className="testimonial-info">
                <h4>Sneha Gupta</h4>
                <p>Data Analyst</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="dashboard-footer">
        <div className="footer-content">
          <div className="footer-brand">
            <h2><FiTarget /> CareerPilot</h2>
            <p>Your intelligent career companion. Track, prepare, and succeed in your placement journey.</p>
          </div>
          <div className="footer-links">
            <div className="footer-column">
              <h4>Product</h4>
              <ul>
                <li><Link to="/dashboard">Dashboard</Link></li>
                <li><Link to="/career-ai">AI Assistant</Link></li>
                <li><Link to="/resume-analyzer">Resume Analyzer</Link></li>
                <li><Link to="/resume-chat">Skill Gap Chat</Link></li>
              </ul>
            </div>
            <div className="footer-column">
              <h4>Company</h4>
              <ul>
                <li><a href="#">About Us</a></li>
                <li><a href="#">Careers</a></li>
                <li><a href="#">Contact</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="footer-bottom">
          <p>&copy; 2026 CareerPilot. All Rights Reserved.</p>
          <div className="social-links">
            <a href="https://github.com/Prkr49/CareerPilot" target="_blank" rel="noopener noreferrer" className="social-icon"><FiGithub /></a>
            <a href="#" className="social-icon"><FiLinkedin /></a>
            <a href="mailto:auth.careerpilot@gmail.com?subject=CareerPilot%20Support" className="social-icon"><FiMail /></a>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default Dashboard;
