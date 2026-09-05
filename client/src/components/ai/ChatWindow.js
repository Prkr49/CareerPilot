import React from "react";
import ChatMessage from "./ChatMessage";
import TypingIndicator from "./TypingIndicator";

function ChatWindow({ messages }) {
  if (!messages || messages.length === 1) {
    return (
      <div className="welcome-container">
        <div className="robot">🤖</div>

        <h1>Welcome to CareerPilot AI</h1>

        <p>
          Your personal AI assistant for placements, interviews, resumes
          and career guidance.
        </p>

        <div className="cards">
          <div className="card">
            <h3>💼 Interview Preparation</h3>
            <p>Company specific interview guidance.</p>
          </div>

          <div className="card">
            <h3>📄 Resume Review</h3>
            <p>Improve your resume with AI.</p>
          </div>

          <div className="card">
            <h3>🚀 Career Roadmap</h3>
            <p>Personalized learning roadmap.</p>
          </div>

          <div className="card">
            <h3>💻 Coding Help</h3>
            <p>DSA, Java, React, Node.js and more.</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="messages">
      {messages.map((msg, index) =>
        msg.sender === "ai" && msg.text === "🤖 Thinking..." ? (
          <TypingIndicator key={index} />
        ) : (
          <ChatMessage key={index} msg={msg} />
        )
      )}
    </div>
  );
}

export default ChatWindow;
