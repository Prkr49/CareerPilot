import React, { useEffect, useRef } from "react";
import ChatMessage from "./ChatMessage";
import TypingIndicator from "./TypingIndicator";

const STARTER_PROMPTS = [
  {
    title: "💼 Interview Preparation",
    desc: "Company specific interview guidance.",
    prompt: "Help me prepare for a full-stack software engineer technical and behavioral interview.",
  },
  {
    title: "📄 Resume Review",
    desc: "Improve your resume with AI.",
    prompt: "What are the highest-impact improvements I should make to my software engineering resume for ATS?",
  },
  {
    title: "🚀 Career Roadmap",
    desc: "Personalized learning roadmap.",
    prompt: "Create a structured 30-day roadmap to land a MERN stack developer role.",
  },
  {
    title: "💻 Coding Help",
    desc: "DSA, Java, React, Node.js and more.",
    prompt: "Explain how to approach medium-level dynamic programming problems with a simple framework.",
  },
];

function ChatWindow({ messages, onSelectPrompt }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const showWelcome =
    !messages ||
    messages.length === 0 ||
    (messages.length === 1 && messages[0].isWelcome);

  if (showWelcome) {
    return (
      <div className="welcome-container">
        <div className="robot">🤖</div>

        <h1>Welcome to CareerPilot AI</h1>

        <p>
          Your personal AI assistant for placements, interviews, resumes
          and career guidance.
        </p>

        <div className="cards">
          {STARTER_PROMPTS.map((item) => (
            <button
              type="button"
              key={item.title}
              className="card"
              onClick={() => onSelectPrompt && onSelectPrompt(item.prompt)}
            >
              <h3>{item.title}</h3>
              <p>{item.desc}</p>
            </button>
          ))}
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
      <div ref={bottomRef} />
    </div>
  );
}

export default ChatWindow;
