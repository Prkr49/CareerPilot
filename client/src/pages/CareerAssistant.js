import React, { useEffect, useState } from "react";
import "../styles/CareerAssistant.css";

import ChatSidebar from "../components/ai/ChatSidebar";
import ChatHeader from "../components/ai/ChatHeader";
import ChatInput from "../components/ai/ChatInput";
import ChatWindow from "../components/ai/ChatWindow";
import { createChat, getChats, addMessage, deleteChat } from "../services/chatService";

function CareerAssistant() {
  const [messages, setMessages] = useState([
    {
      sender: "ai",
      text: "👋 Hello! I'm CareerPilot AI. Ask me anything about placements, interviews, resumes or coding.",
    },
  ]);

  const [input, setInput] = useState("");
  const [chats, setChats] = useState([]);
  const [currentChat, setCurrentChat] = useState(null);

  useEffect(() => {
    loadChats();
  }, []);

  useEffect(() => {
    if (currentChat) {
      if (currentChat.messages && currentChat.messages.length > 0) {
        setMessages(currentChat.messages);
      } else {
        setMessages([
          {
            sender: "ai",
            text: "👋 Hello! I'm CareerPilot AI. Ask me anything about placements, interviews, resumes or coding.",
          },
        ]);
      }
    }
  }, [currentChat]);

  const loadChats = async () => {
    try {
      const data = await getChats();

      setChats(data);

      if (data.length > 0) {
        setCurrentChat(data[0]);
      }
    } catch (err) {
      console.error(err);
    }
  };
  const handleNewChat = async () => {
    try {
      const chat = await createChat();

      setChats((prev) => [chat, ...prev]);

      setCurrentChat(chat);

      setMessages([
        {
          sender: "ai",
          text: "👋 Hello! I'm CareerPilot AI. Ask me anything about placements, interviews, resumes or coding.",
        },
      ]);
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteChat = async (e, chatId) => {
    e.stopPropagation();
    try {
      await deleteChat(chatId);
      setChats((prev) => prev.filter((c) => c._id !== chatId));
      if (currentChat && currentChat._id === chatId) {
        const remainingChats = chats.filter((c) => c._id !== chatId);
        if (remainingChats.length > 0) {
          setCurrentChat(remainingChats[0]);
        } else {
          setCurrentChat(null);
          setMessages([
            {
              sender: "ai",
              text: "👋 Hello! I'm CareerPilot AI. Ask me anything about placements, interviews, resumes or coding.",
            },
          ]);
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async () => {
    if (!input.trim()) return;

    const userMessage = input;
    setInput("");

    let activeChat = currentChat;
    if (!activeChat) {
      try {
        activeChat = await createChat();
        setChats((prev) => [activeChat, ...prev]);
        setCurrentChat(activeChat);
      } catch (err) {
        console.error("Failed to create chat", err);
        return;
      }
    }

    // Add user message & temporary AI loading indicator to state
    setMessages((prev) => [
      ...prev,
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
      const updatedChat = await addMessage(activeChat._id, "user", userMessage);
      setChats((prev) =>
        prev.map((c) => (c._id === updatedChat._id ? updatedChat : c))
      );
      setCurrentChat((prevChat) =>
        prevChat?._id === updatedChat._id ? updatedChat : prevChat
      );

      if (updatedChat.messages) {
        setMessages(updatedChat.messages);
      }
    } catch (error) {
      console.error(error);

      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          sender: "ai",
          text: "❌ Sorry, something went wrong.",
        };
        return updated;
      });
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
          <ChatWindow messages={messages} />
        </div>
        <ChatInput
          input={input}
          setInput={setInput}
          sendMessage={sendMessage}
        />
      </div>
    </div>
  );
}

export default CareerAssistant;
