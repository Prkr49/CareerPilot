import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { analyzeResume } from "../services/analyzeService";
import "../styles/ResumeAnalyzer.css";
import {
  FiTarget,
  FiUploadCloud,
  FiFile,
  FiFileText,
  FiCheckCircle,
  FiAlertCircle,
  FiArrowLeft,
  FiLoader,
  FiCpu,
  FiMessageCircle,
} from "react-icons/fi";

function ResumeAnalyzer() {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [jobDescription, setJobDescription] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  // Protect page with the existing token-based authentication
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/");
    }
  }, [navigate]);

  const handleFileChange = (e) => {
    setFile(e.target.files[0] || null);
    setError("");
    setResult(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setResult(null);

    if (!file) {
      setError("Please select a resume PDF file.");
      return;
    }
    if (file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are allowed.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds the 5MB limit.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", file);
    if (jobDescription.trim()) {
      formData.append("jobDescription", jobDescription.trim());
    }

    setLoading(true);
    try {
      const data = await analyzeResume(formData);
      setResult(data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem("token");
        navigate("/");
        return;
      }
      setError(err.response?.data?.msg || "Analysis failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="analyzer-wrapper">
      {/* Navbar */}
      <nav className="analyzer-nav">
        <div className="analyzer-brand">
          <FiTarget /> CareerPilot
        </div>
        <button className="analyzer-back" onClick={() => navigate("/dashboard")}>
          <FiArrowLeft /> Back to Dashboard
        </button>
      </nav>

      <div className="analyzer-main">
        <div className="analyzer-head">
          <h1>
            Resume <span>Analyzer</span>
          </h1>
          <p>
            Upload your resume and add a job description. CareerPilot extracts,
            chunks, and retrieves the most relevant sections to score your fit.
          </p>
        </div>

        <div className="analyzer-grid">
          {/* Upload form */}
          <form className="analyzer-form-card" onSubmit={handleSubmit}>
            <label className={`upload-label ${file ? "active" : ""}`}>
              <FiUploadCloud className="upload-icon" />
              <input
                type="file"
                accept="application/pdf"
                className="analyzer-input"
                onChange={handleFileChange}
                disabled={loading}
              />
              {file ? (
                <div className="file-info">
                  <FiFile /> <span>{file.name}</span>
                  <small>{(file.size / 1024).toFixed(1)} KB</small>
                </div>
              ) : (
                <div className="file-info">
                  <span>Click to upload your resume</span>
                  <small>PDF only, up to 5MB</small>
                </div>
              )}
            </label>

            <label className="field-label" htmlFor="analyzer-jd">
              Job Description <span className="optional">(optional)</span>
            </label>
            <textarea
              id="analyzer-jd"
              className="analyzer-textarea"
              placeholder="Paste the job description here to find the most relevant sections of your resume and score your match..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
              disabled={loading}
            ></textarea>

            {error && (
              <div className="alert-banner alert-error">
                <FiAlertCircle className="alert-icon" />
                <span>{error}</span>
              </div>
            )}

            <button type="submit" className="analyzer-submit" disabled={loading}>
              {loading ? (
                <>
                  <FiLoader className="spinner" /> Analyzing...
                </>
              ) : (
                <>
                  <FiCpu /> Analyze Resume
                </>
              )}
            </button>
          </form>

          {/* Results */}
          <div className="analyzer-results">
            {loading && (
              <div className="loading-card">
                <FiLoader className="spinner" />
                <h3>Analyzing your resume...</h3>
                <p>Extracting text, chunking, embedding, and matching against the job description.</p>
              </div>
            )}

            {!loading && result && (
              <>
                {result.message ? (
                  <div className="alert-banner alert-success">
                    <FiCheckCircle className="alert-icon" />
                    <span>{result.message}</span>
                  </div>
                ) : (
                  <div className="alert-banner alert-success">
                    <FiCheckCircle className="alert-icon" />
                    <span>Analysis complete. Top matching resume sections found.</span>
                  </div>
                )}

                <div className="result-card">
                  <div className="result-title">
                    <FiFileText /> Analysis Overview
                  </div>
                  <div className="result-overview">
                    <div className="overview-chip">
                      <div className="value">{result.fileName || "Resume.pdf"}</div>
                      <div className="label">File</div>
                    </div>
                    <div className="overview-chip">
                      <div className="value">{result.numPages}</div>
                      <div className="label">Pages</div>
                    </div>
                    <div className="overview-chip">
                      <div className="value">{result.chunkCount}</div>
                      <div className="label">Chunks</div>
                    </div>
                    {Number.isFinite(result.matchScore) && (
                      <div className="overview-chip score-chip">
                        <div className="value">
                          {Math.max(0, Math.min(100, Math.round(result.matchScore)))}%
                        </div>
                        <div className="label">Match Score</div>
                      </div>
                    )}
                  </div>
                  {result.retrievalMode === "fallback" && (
                    <p className="retrieval-note">
                      Using stored resume chunks fallback (configure MongoDB Atlas Vector Search index for full semantic ranking).
                    </p>
                  )}
                </div>

                {(result.matchingSkills?.length > 0 || result.missingSkills?.length > 0) && (
                  <div className="analyzer-skills-grid">
                    <div className="result-card skill-section good">
                      <div className="result-title">
                        <FiCheckCircle /> Matching Skills
                      </div>
                      <div className="skill-chips">
                        {(result.matchingSkills || []).length === 0 ? (
                          <span className="skill-empty">No matching skills detected.</span>
                        ) : (
                          result.matchingSkills.map((skill, idx) => (
                            <span className="skill-chip good" key={idx}>{skill}</span>
                          ))
                        )}
                      </div>
                    </div>

                    <div className="result-card skill-section missing">
                      <div className="result-title">
                        <FiAlertCircle /> Missing Skills (Gaps)
                      </div>
                      <div className="skill-chips">
                        {(result.missingSkills || []).length === 0 ? (
                          <span className="skill-empty">No skill gaps identified.</span>
                        ) : (
                          result.missingSkills.map((skill, idx) => (
                            <span className="skill-chip missing" key={idx}>{skill}</span>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {result.resumeImprovements?.length > 0 && (
                  <div className="result-card">
                    <div className="result-title">
                      <FiCpu /> Resume Improvement Areas
                    </div>
                    <ol className="insight-list">
                      {result.resumeImprovements.map((item, idx) => (
                        <li key={idx}>{item}</li>
                      ))}
                    </ol>
                  </div>
                )}

                {result.interviewTopics?.length > 0 && (
                  <div className="result-card">
                    <div className="result-title">
                      <FiTarget /> Recommended Interview Topics
                    </div>
                    <ul className="insight-list">
                      {result.interviewTopics.map((topic, idx) => (
                        <li key={idx}>{topic}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {result.retrievedChunks && result.retrievedChunks.length > 0 && (
                  <div className="result-card">
                    <div className="result-title">
                      <FiCpu /> Most Relevant Resume Sections
                    </div>
                    <div className="chunk-list">
                      {result.retrievedChunks.map((chunk, idx) => {
                        const rawScore = Number(chunk.score);
                        const score = Number.isFinite(rawScore)
                          ? Math.max(0, Math.min(100, rawScore * 100))
                          : 0;
                        return (
                          <div className="chunk-item" key={idx}>
                            <div className="score-row">
                              <span className="score-text">
                                {idx + 1}. {result.retrievalMode === "fallback" ? "Resume section" : `Match ${score.toFixed(1)}%`}
                              </span>
                              {result.retrievalMode !== "fallback" && (
                                <div className="score-bar">
                                  <div className="score-fill" style={{ width: `${score}%` }}></div>
                                </div>
                              )}
                            </div>
                            <div className="chunk-text">{chunk.text}</div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {result.analysisId && (
                  <button
                    type="button"
                    className="analyzer-submit"
                    onClick={() =>
                      navigate("/resume-chat", { state: { analysis: result } })
                    }
                  >
                    <FiMessageCircle /> Discuss these results in Skill Gap Chat
                  </button>
                )}
              </>
            )}

            {!loading && !result && (
              <div className="loading-card">
                <FiFileText className="empty-icon" />
                <h3>No analysis yet</h3>
                <p>
                  Upload your resume and optionally add a job description to see
                  your results here.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default ResumeAnalyzer;