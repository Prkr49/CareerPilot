const { GoogleGenerativeAI } = require("@google/generative-ai");

/**
 * Structured JSON contract returned by Gemini for a resume + job description
 * comparison. Keys are produced directly by the model, then normalized.
 */
const ANALYSIS_SCHEMA = {
  type: "OBJECT",
  properties: {
    matchScore: { type: "NUMBER" },
    matchingSkills: { type: "ARRAY", items: { type: "STRING" } },
    missingSkills: { type: "ARRAY", items: { type: "STRING" } },
    resumeImprovements: { type: "ARRAY", items: { type: "STRING" } },
    interviewTopics: { type: "ARRAY", items: { type: "STRING" } },
  },
  required: [
    "matchScore",
    "matchingSkills",
    "missingSkills",
    "resumeImprovements",
    "interviewTopics",
  ],
};

const buildPrompt = ({ jobDescription, retrievedChunks }) => {
  const sections = retrievedChunks
    .map(
      (chunk, idx) =>
        `[Section ${idx + 1}] (relevance ${chunk.score.toFixed(3)})\n${chunk.text}`
    )
    .join("\n\n");

  return [
    "You are an expert career advisor and ATS resume reviewer.",
    "Compare the candidate's resume with the job description.",
    "Base your answer ONLY on the provided job description and resume sections.",
    "In missingSkills, list the TECHNICAL skills (languages, frameworks, tools,",
    "platforms, certifications) required by the job description that are not",
    "evidenced anywhere in the resume sections. Do not invent skills.",
    "In resumeImprovements, give concrete, actionable ways to close those gaps",
    "and to surface existing evidence more clearly.",
    "",
    "JOB DESCRIPTION:",
    jobDescription,
    "",
    "MOST RELEVANT RESUME SECTIONS (higher relevance = better match):",
    sections,
  ].join("\n");
};

const toStringArray = (value) =>
  Array.isArray(value)
    ? value
        .filter((item) => typeof item === "string")
        .map((item) => item.trim())
        .filter(Boolean)
    : [];

const normalizeAnalysis = (parsed) => {
  const rawScore = Number(parsed.matchScore);
  const score = Number.isFinite(rawScore) ? Math.round(rawScore) : 0;

  return {
    matchScore: Math.min(100, Math.max(0, score)),
    matchingSkills: toStringArray(parsed.matchingSkills),
    missingSkills: toStringArray(parsed.missingSkills),
    resumeImprovements: toStringArray(parsed.resumeImprovements),
    interviewTopics: toStringArray(parsed.interviewTopics),
  };
};

const toStructuredResponse = (rawText) => {
  const text = rawText.trim();
  const candidates = [
    text,
    text.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, ""),
  ];
  for (const candidate of candidates) {
    try {
      return normalizeAnalysis(JSON.parse(candidate));
    } catch {
      // try the next candidate
    }
  }
  throw new Error(
    "Gemini returned an unparseable analysis response. Try again or adjust the job description."
  );
};

/**
 * Final RAG generation step: send the retrieved resume chunks together with the
 * job description to Gemini and return a structured match analysis.
 */
exports.generateResumeAnalysis = async ({ jobDescription, retrievedChunks }) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to server/.env to enable resume analysis generation."
    );
  }

  const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash",
  });

  const result = await model.generateContent({
    contents: [
      {
        role: "user",
        parts: [{ text: buildPrompt({ jobDescription, retrievedChunks }) }],
      },
    ],
    generationConfig: {
      responseMimeType: "application/json",
      responseSchema: ANALYSIS_SCHEMA,
      temperature: 0.4,
    },
  });

  return toStructuredResponse(result.response.text());
};