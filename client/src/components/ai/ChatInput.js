import React from "react";

function ChatInput({ input, setInput, sendMessage, disabled = false }) {
  return (
    <div className="chat-input">
      <input
        type="text"
        placeholder="Ask CareerPilot AI anything..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        disabled={disabled}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !disabled) {
            e.preventDefault();
            sendMessage();
          }
        }}
      />

      <button type="button" onClick={() => sendMessage()} disabled={disabled}>
        {disabled ? "Sending..." : "Send"}
      </button>
    </div>
  );
}

export default ChatInput;
