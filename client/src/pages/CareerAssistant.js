import React, { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import "../styles/CareerAssistant.css";

import ChatSidebar from "../components/ai/ChatSidebar";
import ChatHeader from "../components/ai/ChatHeader";
import ChatInput from "../components/ai/ChatInput";
import ChatWindow from "../components/ai/ChatWindow";
import { createChat, getChats, addMessage, deleteChat } from "../services/chatService";

const WELCOME_MESSAGE = {
  sender: "ai",
  isWelcome: true,
  text: "👋 Hello! I'm CareerPilot AI. Ask me anything about placements, interviews, resumes or coding.",
};

function CareerAssistant() {
  const navigate = useNavigate();
  const activeChatIdRef = useRef(null);

  const [messages, setMessages] = useState([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [chats, setChats] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);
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

  const loadChats = useCallback(async () => {
    try {
      const data = await getChats();
      setChats(data);
      if (data.length > 0) {
        setCurrentChat(data[0]);
      }
    } catch (err) {
      if (!handleAuthError(err)) {
        console.error(err);
      }
    }
  }, [handleAuthError]);

  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/");
      return;
    }
    loadChats();
  }, [navigate, loadChats]);

  useEffect(() => {
    activeChatIdRef.current = currentChat?._id || null;
    if (currentChat) {
      if (currentChat.messages && currentChat.messages.length > 0) {
        setMessages(currentChat.messages);
      } else {
        setMessages([WELCOME_MESSAGE]);
      }
    }
  }, [currentChat]);

  const handleNewChat = async () => {
    try {
      const chat = await createChat();
      setChats((prev) => [chat, ...prev]);
      setCurrentChat(chat);
      setMessages([WELCOME_MESSAGE]);
    } catch (err) {
      if (!handleAuthError(err)) {
        console.error(err);
      }
    }
  };

  const handleDeleteChat = async (e, chatId) => {
    e.stopPropagation();
    try {
      await deleteChat(chatId);
      setChats((prev) => {
        const remaining = prev.filter((c) => c._id !== chatId);
        if (activeChatIdRef.current === chatId) {
          if (remaining.length > 0) {
            setCurrentChat(remaining[0]);
          } else {
            setCurrentChat(null);
            setMessages([WELCOME_MESSAGE]);
          }
        }
        return remaining;
      });
    } catch (err) {
      if (!handleAuthError(err)) {
        console.error(err);
      }
    }
  };

  const sendMessage = async (promptOverride) => {
    const userMessage = String(promptOverride ?? input).trim();
    if (!userMessage || sending) return;

    setInput("");
    setSending(true);

    let activeChat = currentChat;
    if (!activeChat) {
      try {
        activeChat = await createChat();
        activeChatIdRef.current = activeChat._id;
        setChats((prev) => [activeChat, ...prev]);
        setCurrentChat(activeChat);
      } catch (err) {
        if (!handleAuthError(err)) {
          console.error("Failed to create chat", err);
        }
        setSending(false);
        return;
      }
    }

    const requestChatId = activeChat._id;

    // Add user message & temporary AI loading indicator to state
    setMessages((prev) => [
      ...prev.filter((m) => !m.isWelcome),
      {
        sender: "user",
        text: userMessage,
      },
      {
        sender: "ai",
        text: "🤖 Thinking...",
      },
    ]);

    try {
      // Single network call: saves user msg, gets Gemini response, saves AI msg & returns updated chat
      const updatedChat = await addMessage(requestChatId, "user", userMessage);
      setChats((prev) =>
        prev.map((c) => (c._id === updatedChat._id ? updatedChat : c))
      );

      if (activeChatIdRef.current === updatedChat._id) {
        setCurrentChat(updatedChat);
        if (updatedChat.messages) {
          setMessages(updatedChat.messages);
        }
      }
    } catch (error) {
      if (!handleAuthError(error)) {
        console.error(error);
        if (activeChatIdRef.current === requestChatId) {
          setMessages((prev) => {
            const updated = [...prev];
            updated[updated.length - 1] = {
              sender: "ai",
              text: "❌ Sorry, something went wrong.",
            };
            return updated;
          });
        }
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="career-page">
      <ChatSidebar
        chats={chats}
        currentChat={currentChat}
        setCurrentChat={setCurrentChat}
        handleNewChat={handleNewChat}
        handleDeleteChat={handleDeleteChat}
      />

      <div className="career-main">
        <ChatHeader />

        <div className="chat-area">
          <ChatWindow
            messages={messages}
            onSelectPrompt={(prompt) => sendMessage(prompt)}
          />
        </div>
        <ChatInput
          input={input}
          setInput={setInput}
          sendMessage={sendMessage}
          disabled={sending}
        />
      </div>
    </div>
  );
}

export default CareerAssistant;
