import React from "react";

function ChatHeader() {
  return (
    <div className="chat-header">
      <div className="header-left">
        <div className="ai-logo">🤖</div>

        <div>
          <h2>CareerPilot AI</h2>
          <p>Your Personal Career Assistant</p>
        </div>
      </div>

      {/* <button className="new-chat-btn">+ New Chat</button>*/}
    </div>
  );
}

export default ChatHeader;
