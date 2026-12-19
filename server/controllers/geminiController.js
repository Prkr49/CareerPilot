const { GoogleGenerativeAI } = require("@google/generative-ai");

const SYSTEM_INSTRUCTION =
  "You are CareerPilot AI, an expert career mentor specializing in interview preparation, resume optimization, coding assistance (DSA, system design, full-stack development), and personalized career guidance. Provide clear, structured, actionable Markdown responses.";

exports.askGemini = async (req, res) => {
  try {
    const { prompt } = req.body;
    if (!prompt || !String(prompt).trim()) {
      return res.status(400).json({ msg: "Prompt is required" });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({ msg: "Gemini API key is not configured." });
    }

    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    const model = genAI.getGenerativeModel({
      model: process.env.GEMINI_MODEL || "gemini-2.5-flash",
      systemInstruction: SYSTEM_INSTRUCTION,
    });

    const result = await model.generateContent(String(prompt).trim());
    res.json({ response: result.response.text() });
  } catch (error) {
    console.error("Gemini Controller Error:", error);
    res.status(500).json({ response: "Sorry, I couldn't generate a response." });
  }
};
