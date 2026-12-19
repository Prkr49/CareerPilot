import React, { useState } from "react";

function ChatSidebar({ chats, currentChat, setCurrentChat, handleNewChat, handleDeleteChat }) {
  const [searchQuery, setSearchQuery] = useState("");

  const filteredChats = (chats || []).filter((chat) =>
    (chat.title || "New Chat").toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="chat-sidebar">
      <h2 className="sidebar-logo">CareerPilot AI</h2>

      <button className="sidebar-btn" onClick={handleNewChat}>
        + New Chat
      </button>

      <div className="sidebar-search-container">
        <span className="search-icon">🔍</span>
        <input 
          type="text" 
          className="sidebar-search" 
          placeholder="Search chats..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      <h4 className="history-heading">Recent Chats</h4>

      <div className="history-list">
        {filteredChats.length === 0 ? (
          <p>No chats found</p>
        ) : (
          filteredChats.map((chat) => (
            <div
              key={chat._id}
              className={
                currentChat?._id === chat._id
                  ? "history-item active"
                  : "history-item"
              }
              onClick={() => setCurrentChat(chat)}
            >
              <span className="history-item-title">
                {chat.analysisId ? "📄 " : "💬 "}
                {chat.title || "New Chat"}
                {chat.analysisId && <span className="rag-badge">RAG</span>}
              </span>
              <button 
                className="delete-btn" 
                onClick={(e) => handleDeleteChat(e, chat._id)}
                title="Delete chat"
              >
                🗑
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default ChatSidebar;
