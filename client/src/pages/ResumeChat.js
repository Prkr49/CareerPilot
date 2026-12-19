import React, { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  FiAlertCircle,
  FiArrowLeft,
  FiCheckCircle,
  FiCpu,
  FiFile,
  FiFileText,
  FiLoader,
  FiMessageCircle,
  FiPlus,
  FiSend,
  FiTarget,
  FiTrash2,
  FiUploadCloud,
} from "react-icons/fi";
import ChatMessage from "../components/ai/ChatMessage";
import TypingIndicator from "../components/ai/TypingIndicator";
import { analyzeResume, getAnalysis } from "../services/analyzeService";
import {
  addMessage,
  createChat,
  deleteChat,
  getChat,
  getChats,
} from "../services/chatService";
import "../styles/ResumeChat.css";

const GREETING =
  "👋 Your resume and job description are indexed. Ask me which technical skills you are missing, how to improve your resume, or for a learning plan.";

const QUICK_PROMPTS = [
  "Which technical skills am I missing for this job?",
  "How can I improve my resume for this role?",
  "Give me a 30-day learning plan for the missing skills.",
];

function ResumeChat() {
  const navigate = useNavigate();
  const location = useLocation();
  const bottomRef = useRef(null);
  const initializedAnalysisRef = useRef(null);

  const [resumeFile, setResumeFile] = useState(null);
  const [jdFile, setJdFile] = useState(null);
  const [jdText, setJdText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [analysis, setAnalysis] = useState(null);
  const [chat, setChat] = useState(null);
  const [chats, setChats] = useState([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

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

  const loadChats = async () => {
    const data = await getChats();
    const resumeChats = data.filter((item) => item.analysisId);
    setChats(resumeChats);
    return resumeChats;
  };

  const openChat = async (item) => {
    setError("");
    try {
      const [fullChat, savedAnalysis] = await Promise.all([
        getChat(item._id),
        getAnalysis(item.analysisId),
      ]);
      setChat(fullChat);
      setAnalysis(savedAnalysis);
      setMessages(
        fullChat.messages?.length > 0
          ? fullChat.messages
          : [{ sender: "ai", text: GREETING }]
      );
    } catch (err) {
      if (!handleAuthError(err)) {
        setError("Could not open this chat. Please try again.");
      }
    }
  };

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/");
      return;
    }

    const incoming = location.state?.analysis;
    const initialize = async () => {
      try {
        const available = await loadChats();

        if (
          incoming?.analysisId &&
          initializedAnalysisRef.current !== incoming.analysisId
        ) {
          initializedAnalysisRef.current = incoming.analysisId;
          const existing = available.find(
            (item) => item.analysisId === incoming.analysisId
          );
          const active =
            existing || (await createChat(incoming.analysisId));

          if (!existing) setChats((prev) => [active, ...prev]);

          setAnalysis(incoming);
          setChat(active);
          setMessages(
            active.messages?.length > 0
              ? active.messages
              : [{ sender: "ai", text: GREETING }]
          );
        }
      } catch (err) {
        if (!handleAuthError(err)) {
          setError("Could not load your resume chats.");
        }
      }
    };

    initialize();
  }, [navigate, location.state, handleAuthError]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleUpload = async (e) => {
    e.preventDefault();
    setError("");

    if (!resumeFile) {
      setError("Please select your resume PDF.");
      return;
    }
    if (
      resumeFile.type !== "application/pdf" &&
      !resumeFile.name.toLowerCase().endsWith(".pdf")
    ) {
      setError("Resume must be a PDF file.");
      return;
    }
    if (resumeFile.size > 5 * 1024 * 1024) {
      setError("Resume exceeds the 5MB limit.");
      return;
    }
    if (!jdFile && !jdText.trim()) {
      setError("Upload a job description file or paste the job description.");
      return;
    }
    if (jdFile && jdFile.size > 5 * 1024 * 1024) {
      setError("Job description file exceeds the 5MB limit.");
      return;
    }

    const formData = new FormData();
    formData.append("resume", resumeFile);
    if (jdText.trim()) formData.append("jobDescription", jdText.trim());
    if (jdFile) formData.append("jobDescription", jdFile);

    setLoading(true);
    try {
      const result = await analyzeResume(formData);
      const newChat = await createChat(result.analysisId);

      setAnalysis(result);
      setChat(newChat);
      setMessages([{ sender: "ai", text: GREETING }]);
      setChats((prev) => [newChat, ...prev]);
    } catch (err) {
      if (!handleAuthError(err)) {
        setError(err.response?.data?.msg || "Analysis failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async (question = input) => {
    const text = String(question).trim();

    if (!text || !chat || sending) return;

    setInput("");
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { sender: "user", text },
      { sender: "ai", text: "🤖 Thinking..." },
    ]);

    try {
      const updated = await addMessage(chat._id, "user", text);
      setChat(updated);
      setChats((prev) =>
        prev.map((item) => (item._id === updated._id ? updated : item))
      );
      setMessages(updated.messages || []);
    } catch (err) {
      if (!handleAuthError(err)) {
        setMessages((prev) => {
          const next = [...prev];
          next[next.length - 1] = {
            sender: "ai",
            text: "❌ Something went wrong. Please try again.",
          };
          return next;
        });
      }
    } finally {
      setSending(false);
    }
  };

  const startNewAnalysis = () => {
    setAnalysis(null);
    setChat(null);
    setMessages([]);
    setInput("");
    setResumeFile(null);
    setJdFile(null);
    setJdText("");
    setError("");
  };

  const removeChat = async (e, id) => {
    e.stopPropagation();
    try {
      await deleteChat(id);
      setChats((prev) => prev.filter((item) => item._id !== id));
      if (chat?._id === id) startNewAnalysis();
    } catch (err) {
      if (!handleAuthError(err)) {
        setError("Could not delete the chat.");
      }
    }
  };

  const logout = () => {
    localStorage.removeItem("token");
    navigate("/");
  };

  const score = Math.max(0, Math.min(100, Number(analysis?.matchScore) || 0));

  return (
    <div className="rc-wrapper">
      <nav className="rc-nav">
        <div className="rc-brand">
          <FiTarget /> CareerPilot <span>Skill Gap Chat</span>
        </div>
        <div className="rc-nav-actions">
          <button className="rc-nav-btn" onClick={() => navigate("/dashboard")}>
            <FiArrowLeft /> Dashboard
          </button>
          <button className="rc-nav-btn rc-nav-primary" onClick={startNewAnalysis}>
            <FiPlus /> New analysis
          </button>
          <button className="rc-nav-btn" onClick={logout}>
            Logout
          </button>
        </div>
      </nav>

      {error && (
        <div className="rc-error">
          <FiAlertCircle /> {error}
        </div>
      )}

      <div className="rc-layout">
        <aside className="rc-sidebar">
          <h3>
            <FiMessageCircle /> Resume chats
          </h3>
          <div className="rc-history">
            {chats.length === 0 ? (
              <p className="rc-empty-history">
                No resume chats yet. Upload a resume and job description to start.
              </p>
            ) : (
              chats.map((item) => (
                <div
                  key={item._id}
                  className={
                    chat?._id === item._id
                      ? "rc-history-item active"
                      : "rc-history-item"
                  }
                  onClick={() => openChat(item)}
                >
                  <span>💬 {item.title}</span>
                  <button
                    className="rc-delete"
                    title="Delete chat"
                    onClick={(e) => removeChat(e, item._id)}
                  >
                    <FiTrash2 />
                  </button>
                </div>
              ))
            )}
          </div>
        </aside>

        <main className="rc-main">
          {!analysis && (
            <section className="rc-upload-card">
              <div className="rc-upload-head">
                <div className="rc-badge">
                  <FiCpu /> RAG powered
                </div>
                <h1>Find the skills you are missing</h1>
                <p>
                  Upload your resume and the job description. CareerPilot indexes
                  your resume, retrieves the most relevant sections, and lets you
                  chat about the exact gaps and how to close them.
                </p>
              </div>

              <form className="rc-upload-form" onSubmit={handleUpload}>
                <label className={`rc-dropzone ${resumeFile ? "filled" : ""}`}>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => setResumeFile(e.target.files[0] || null)}
                    disabled={loading}
                  />
                  <FiUploadCloud className="rc-drop-icon" />
                  <strong>{resumeFile ? resumeFile.name : "Upload your resume"}</strong>
                  <small>
                    {resumeFile
                      ? `${(resumeFile.size / 1024).toFixed(1)} KB`
                      : "PDF only, up to 5MB"}
                  </small>
                </label>

                <label className={`rc-dropzone ${jdFile ? "filled" : ""}`}>
                  <input
                    type="file"
                    accept=".pdf,.txt,.md,application/pdf,text/plain"
                    onChange={(e) => setJdFile(e.target.files[0] || null)}
                    disabled={loading}
                  />
                  <FiFileText className="rc-drop-icon" />
                  <strong>
                    {jdFile ? jdFile.name : "Upload job description (optional)"}
                  </strong>
                  <small>PDF, TXT or MD, up to 5MB</small>
                </label>

                <label className="rc-field-label" htmlFor="rc-jd-text">
                  Or paste the job description
                </label>
                <textarea
                  id="rc-jd-text"
                  className="rc-textarea"
                  placeholder="Paste the job description here..."
                  value={jdText}
                  onChange={(e) => setJdText(e.target.value)}
                  disabled={loading}
                />

                <button className="rc-primary-btn" type="submit" disabled={loading}>
                  {loading ? (
                    <>
                      <FiLoader className="rc-spin" /> Indexing &amp; analyzing...
                    </>
                  ) : (
                    <>
                      <FiCpu /> Analyze &amp; start chat
                    </>
                  )}
                </button>
              </form>
            </section>
          )}

          {analysis && (
            <>
              <section className="rc-insights">
                <div className="rc-insights-head">
                  <div>
                    <h2>
                      <FiFile /> {analysis.fileName || "Resume"}
                    </h2>
                    <p>
                      {analysis.jobDescriptionFileName ||
                        "Pasted job description"}
                      {analysis.chunkCount ? ` · ${analysis.chunkCount} chunks indexed` : ""}
                    </p>
                  </div>
                  <div className="rc-score">
                    <strong>{score}%</strong>
                    <span>match score</span>
                  </div>
                </div>

                <div className="rc-skill-grid">
                  <div className="rc-skill-card good">
                    <h3>
                      <FiCheckCircle /> Skills you already have
                    </h3>
                    <ul>
                      {(analysis.matchingSkills || []).length === 0 ? (
                        <li>No matching skills identified.</li>
                      ) : (
                        analysis.matchingSkills.map((skill, index) => (
                          <li key={index}>{skill}</li>
                        ))
                      )}
                    </ul>
                  </div>

                  <div className="rc-skill-card missing">
                    <h3>
                      <FiAlertCircle /> Missing technical skills
                    </h3>
                    <ul>
                      {(analysis.missingSkills || []).length === 0 ? (
                        <li>No gaps identified.</li>
                      ) : (
                        analysis.missingSkills.map((skill, index) => (
                          <li key={index}>{skill}</li>
                        ))
                      )}
                    </ul>
                  </div>
                </div>

                <div className="rc-detail-grid">
                  <div className="rc-detail-card">
                    <h3>How to improve</h3>
                    <ol>
                      {(analysis.resumeImprovements || []).length === 0 ? (
                        <li>No suggestions available.</li>
                      ) : (
                        analysis.resumeImprovements.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))
                      )}
                    </ol>
                  </div>
                  <div className="rc-detail-card">
                    <h3>Interview topics to prepare</h3>
                    <ul>
                      {(analysis.interviewTopics || []).length === 0 ? (
                        <li>No topics available.</li>
                      ) : (
                        analysis.interviewTopics.map((item, index) => (
                          <li key={index}>{item}</li>
                        ))
                      )}
                    </ul>
                  </div>
                </div>

                {analysis.retrievalMode === "fallback" && (
                  <p className="rc-error" style={{ margin: "0.75rem 0 0", background: "#fef3c7", color: "#92400e", borderColor: "#fde68a" }}>
                    Using stored resume chunks fallback (configure MongoDB Atlas Vector Search index for full semantic ranking).
                  </p>
                )}

                {analysis.retrievedChunks?.length > 0 && (
                  <details className="rc-sources">
                    <summary>Resume sections used by the retrieval step</summary>
                    {analysis.retrievedChunks.map((chunk, index) => {
                      const rawRelevance = Math.round((Number(chunk.score) || 0) * 100);
                      const relevance = Math.max(0, Math.min(100, rawRelevance));
                      return (
                        <div className="rc-source" key={index}>
                          <div className="rc-source-bar">
                            <span>
                              Section {index + 1}
                              {analysis.retrievalMode !== "fallback"
                                ? ` · ${relevance}% relevance`
                                : ""}
                            </span>
                            {analysis.retrievalMode !== "fallback" && (
                              <div>
                                <div style={{ width: `${relevance}%` }}></div>
                              </div>
                            )}
                          </div>
                          <p>{chunk.text}</p>
                        </div>
                      );
                    })}
                  </details>
                )}
              </section>

              <section className="rc-chat">
                <div className="rc-chat-head">
                  <div className="rc-chat-avatar">🤖</div>
                  <div>
                    <h3>Ask about your skill gaps</h3>
                    <p>Answers are grounded in your resume and the job description.</p>
                  </div>
                </div>

                <div className="rc-messages">
                  {messages.map((msg, index) =>
                    msg.sender === "ai" && msg.text === "🤖 Thinking..." ? (
                      <TypingIndicator key={index} />
                    ) : (
                      <ChatMessage key={index} msg={msg} />
                    )
                  )}
                  <div ref={bottomRef} />
                </div>

                <div className="rc-quick-prompts">
                  {QUICK_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => sendMessage(prompt)}
                      disabled={sending}
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                <div className="rc-chat-input">
                  <input
                    type="text"
                    placeholder="Ask about missing skills, improvements, or interview prep..."
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        sendMessage();
                      }
                    }}
                    disabled={sending}
                  />
                  <button
                    type="button"
                    onClick={() => sendMessage()}
                    disabled={sending}
                  >
                    <FiSend /> Send
                  </button>
                </div>
              </section>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default ResumeChat;
