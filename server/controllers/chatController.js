const Chat = require("../models/Chat");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Helper to query Gemini AI
const getAiResponse = async (prompt) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return "Gemini API key is not configured.";
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
    });
    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("Gemini AI Error:", error);
    return "Sorry, I couldn't generate a response.";
  }
};

// Create a new chat
exports.createChat = async (req, res) => {
  try {
    const chat = await Chat.create({
      user: req.user,
      title: "New Chat",
      messages: [],
    });

    res.status(201).json(chat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to create chat" });
  }
};

// Get all chats of logged-in user
exports.getChats = async (req, res) => {
  try {
    const chats = await Chat.find({ user: req.user }).sort({
      updatedAt: -1,
    });

    res.json(chats);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch chats" });
  }
};

// Get one chat
exports.getChat = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user,
    });

    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    res.json(chat);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch chat" });
  }
};

// Delete chat
exports.deleteChat = async (req, res) => {
  try {
    const chat = await Chat.findOneAndDelete({
      _id: req.params.id,
      user: req.user,
    });

    if (!chat) {
      return res.status(404).json({ message: "Chat not found" });
    }

    res.json({ message: "Chat deleted" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to delete chat" });
  }
};

// Save messages to a chat and generate AI response if user message
exports.addMessage = async (req, res) => {
  try {
    const { sender = "user", text } = req.body;

    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user,
    });

    if (!chat) {
      return res.status(404).json({
        message: "Chat not found",
      });
    }

    chat.messages.push({
      sender,
      text,
    });

    // Rename chat using first user message
    if (chat.title === "New Chat" && sender === "user") {
      chat.title = text.length > 35 ? text.substring(0, 35) + "..." : text;
    }

    // Generate AI response if message is from user
    if (sender === "user") {
      const aiText = await getAiResponse(text);
      chat.messages.push({
        sender: "ai",
        text: aiText,
      });
    }

    await chat.save();

    res.json(chat);
  } catch (err) {
    console.error(err);

    res.status(500).json({
      message: "Failed to save message",
    });
  }
};
