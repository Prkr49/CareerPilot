import React from "react";
import { useNavigate } from "react-router-dom";
import { FiArrowLeft, FiMessageCircle } from "react-icons/fi";

function ChatHeader() {
  const navigate = useNavigate();

  return (
    <div className="chat-header">
      <div className="header-left">
        <div className="ai-logo">🤖</div>

        <div>
          <h2>CareerPilot AI</h2>
          <p>Your Personal Career Assistant</p>
        </div>
      </div>

      <div className="header-actions">
        <button
          type="button"
          className="header-nav-btn"
          onClick={() => navigate("/resume-chat")}
        >
          <FiMessageCircle /> Skill Gap Chat
        </button>
        <button
          type="button"
          className="header-nav-btn"
          onClick={() => navigate("/dashboard")}
        >
          <FiArrowLeft /> Dashboard
        </button>
      </div>
    </div>
  );
}

export default ChatHeader;
