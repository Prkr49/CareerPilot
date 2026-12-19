const { GoogleGenerativeAIEmbeddings } = require("@langchain/google-genai");

const getEmbeddingModel = () =>
  process.env.GEMINI_EMBEDDING_MODEL || "gemini-embedding-2";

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
const getDocumentEmbeddings = () => {
  const model = getEmbeddingModel();
  return new GoogleGenerativeAIEmbeddings({
    apiKey: getApiKey(),
    model,
    modelName: model,
    taskType: "RETRIEVAL_DOCUMENT",
  });
};

/**
 * Embeddings instance for a search query (job description / follow-up question).
 * taskType RETRIEVAL_QUERY matches query-side embedding to indexed text.
 */
const getQueryEmbeddings = () => {
  const model = getEmbeddingModel();
  return new GoogleGenerativeAIEmbeddings({
    apiKey: getApiKey(),
    model,
    modelName: model,
    taskType: "RETRIEVAL_QUERY",
  });
};

module.exports = { getDocumentEmbeddings, getQueryEmbeddings, getEmbeddingModel };