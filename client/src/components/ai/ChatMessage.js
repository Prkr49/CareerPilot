import React from "react";
import ReactMarkdown from "react-markdown";

function ChatMessage({ msg }) {
  return (
    <div
      className={`message ${
        msg.sender === "user" ? "user-message" : "ai-message"
      }`}
    >
      <ReactMarkdown>{msg.text}</ReactMarkdown>
    </div>
  );
}

export default ChatMessage;
