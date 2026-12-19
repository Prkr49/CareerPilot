const mongoose = require("mongoose");
const Chat = require("../models/Chat");
const ResumeAnalysis = require("../models/ResumeAnalysis");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const { searchSimilarChunks } = require("../services/vectorService");
const {
  generateRagChatAnswer,
  toGeminiHistory,
} = require("../services/ragChatService");

const CAREER_SYSTEM_INSTRUCTION = [
  "You are CareerPilot AI, a personalized career mentor and technical coach.",
  "Help candidates with:",
  "- Interview preparation (behavioral STAR answers, technical & system design prep, company-specific tips)",
  "- Resume reviews and ATS optimization",
  "- Coding assistance (DSA, algorithms, debugging, React, Node.js, Java, Python, SQL)",
  "- Personalized career roadmaps, learning plans, and job search strategy",
  "Use clear, concise, well-structured Markdown formatting with actionable steps.",
].join("\n");

// Helper to query Gemini AI for multi-turn general career chats
const getAiResponse = async (prompt, history = []) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return "Gemini API key is not configured.";
    }
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      systemInstruction: CAREER_SYSTEM_INSTRUCTION,
    });

    const formattedHistory = toGeminiHistory(history);
    while (
      formattedHistory.length > 0 &&
      formattedHistory[formattedHistory.length - 1].role === "user"
    ) {
      formattedHistory.pop();
    }

    const result = await model.generateContent({
      contents: [
        ...formattedHistory,
        {
          role: "user",
          parts: [{ text: String(prompt) }],
        },
      ],
      generationConfig: { temperature: 0.5 },
    });
    return result.response.text() || "Sorry, I couldn't generate a response.";
  } catch (error) {
    console.error("Gemini AI Error:", error);
    return "Sorry, I couldn't generate a response.";
  }
};

// Create a new chat, optionally linked to a saved resume analysis
exports.createChat = async (req, res) => {
  try {
    const { analysisId } = req.body || {};

    let analysis = null;
    if (analysisId) {
      if (!mongoose.isValidObjectId(analysisId)) {
        return res.status(400).json({ message: "Invalid analysis id" });
      }

      analysis = await ResumeAnalysis.findOne({
        _id: analysisId,
        user: req.user,
      });

      if (!analysis) {
        return res.status(404).json({ message: "Resume analysis not found" });
      }
    }

    const chat = await Chat.create({
      user: req.user,
      title: analysis
        ? `Resume · ${analysis.fileName || "analysis"}`
        : "New Chat",
      analysisId: analysis?._id || null,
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
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid chat id" });
    }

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
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid chat id" });
    }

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

// Save messages to a chat and generate a RAG-grounded AI response when the
// chat is linked to a resume analysis.
exports.addMessage = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid chat id" });
    }

    const { sender = "user", text } = req.body;

    if (!["user", "ai"].includes(sender)) {
      return res.status(400).json({ message: "Invalid message sender" });
    }

    const cleanedText = String(text || "").trim();
    if (!cleanedText) {
      return res.status(400).json({ message: "Message text is required" });
    }

    const chat = await Chat.findOne({
      _id: req.params.id,
      user: req.user,
    });

    if (!chat) {
      return res.status(404).json({
        message: "Chat not found",
      });
    }

    const history = chat.messages.map((message) => ({
      sender: message.sender,
      text: message.text,
    }));

    chat.messages.push({
      sender,
      text: cleanedText,
    });

    // Rename chat using first user message
    if (chat.title === "New Chat" && sender === "user") {
      chat.title =
        cleanedText.length > 35
          ? cleanedText.substring(0, 35) + "..."
          : cleanedText;
    }

    // Generate AI response if message is from user
    if (sender === "user") {
      const analysis = chat.analysisId
        ? await ResumeAnalysis.findOne({
            _id: chat.analysisId,
            user: req.user,
          })
        : null;

      let aiText;

      if (analysis) {
        let retrievedChunks =
          analysis.retrievedChunks?.length > 0
            ? analysis.retrievedChunks
            : (analysis.chunks || []).slice(0, 5).map((chunk) => ({
                text: chunk.text,
                score: 0,
              }));

        // Re-retrieve sections using the follow-up question as the query.
        // Fall back to the sections saved at upload time if vector search is
        // unavailable (for example, before the Atlas index is created).
        try {
          const freshChunks = await searchSimilarChunks({
            userId: req.user,
            analysisId: chat.analysisId,
            queryText: cleanedText,
            k: 5,
          });
          if (freshChunks.length > 0) {
            retrievedChunks = freshChunks;
          }
        } catch (error) {
          console.error("Chat vector retrieval failed:", error.message);
        }

        aiText = await generateRagChatAnswer({
          question: cleanedText,
          analysis,
          retrievedChunks,
          history,
        });
      } else {
        aiText = await getAiResponse(cleanedText, history);
      }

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
