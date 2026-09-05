import React from "react";

function ChatInput({ input, setInput, sendMessage }) {
  return (
    <div className="chat-input">
      <input
        type="text"
        placeholder="Ask CareerPilot AI anything..."
        value={input}
        onChange={(e) => setInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            sendMessage();
          }
        }}
      />

      <button onClick={sendMessage}>Send</button>
    </div>
  );
}

export default ChatInput;
