const { GoogleGenerativeAIEmbeddings } = require("@langchain/google-genai");

const EMBEDDING_MODEL = process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2";

const getApiKey = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to server/.env to enable resume embedding and retrieval."
    );
  }
  return apiKey;
};

/**
 * Embeddings instance for chunk/document text.
 * taskType RETRIEVAL_DOCUMENT is how Google suggests tuning for indexed text.
 */
const getDocumentEmbeddings = () =>
  new GoogleGenerativeAIEmbeddings({
    apiKey: getApiKey(),
    modelName: EMBEDDING_MODEL,
    taskType: "RETRIEVAL_DOCUMENT",
  });

/**
 * Embeddings instance for a search query (job description).
 * taskType RETRIEVAL_QUERY matches query-side embedding to indexed text.
 */
const getQueryEmbeddings = () =>
  new GoogleGenerativeAIEmbeddings({
    apiKey: getApiKey(),
    modelName: EMBEDDING_MODEL,
    taskType: "RETRIEVAL_QUERY",
  });

module.exports = { getDocumentEmbeddings, getQueryEmbeddings };