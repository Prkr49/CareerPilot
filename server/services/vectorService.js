const mongoose = require("mongoose");
const { MongoDBAtlasVectorSearch } = require("@langchain/mongodb");
const {
  getDocumentEmbeddings,
  getQueryEmbeddings,
} = require("./embeddingService");

const TEXT_KEY = "chunk";
const EMBEDDING_KEY = "embedding";

const getCollectionName = () =>
  process.env.ATLAS_VECTOR_COLLECTION || "resume_embeddings";
const getIndexName = () =>
  process.env.ATLAS_VECTOR_INDEX || "resume_vector_index";

const getCollection = async () => {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection is not ready");
  }
  return db.collection(getCollectionName());
};

const getStore = async (embeddings) => {
  const collection = await getCollection();
  return new MongoDBAtlasVectorSearch(embeddings, {
    collection,
    indexName: getIndexName(),
    textKey: TEXT_KEY,
    embeddingKey: EMBEDDING_KEY,
  });
};

/**
 * Embed and store resume chunks as vectors in MongoDB Atlas.
 * Each vector document is tagged with the owning user + analysis id
 * so retrieval can be scoped per user/analysis.
 *
 * Explicitly embeds and validates non-empty vectors because
 * @langchain/google-genai v2 uses Promise.allSettled and silently returns
 * empty arrays when a batch embedding request fails.
 *
 * @param {Object} params
 * @param {string} params.userId - mongoose user id
 * @param {string|mongoose.Types.ObjectId} params.analysisId - mongoose analysis id
 * @param {import("@langchain/core/documents").Document[]} params.docs
 */
const storeResumeChunks = async ({ userId, analysisId, docs }) => {
  if (!Array.isArray(docs) || docs.length === 0) {
    return [];
  }

  const embeddings = getDocumentEmbeddings();
  const texts = docs.map((doc) => doc.pageContent);
  const vectors = await embeddings.embedDocuments(texts);

  const hasInvalidVector =
    vectors.length !== docs.length ||
    vectors.some((vec) => !Array.isArray(vec) || vec.length === 0);

  if (hasInvalidVector) {
    throw new Error(
      "Failed to generate embeddings for resume chunks. Verify GEMINI_API_KEY and GEMINI_EMBEDDING_MODEL in server/.env."
    );
  }

  const store = await getStore(embeddings);
  return store.addVectors(vectors, docs);
};

/**
 * Embed a query (job description or follow-up question) and return the most
 * similar resume chunks using MongoDB Atlas Vector Search.
 *
 * @param {Object} params
 * @param {string} params.userId - owner of the vectors to search
 * @param {string|mongoose.Types.ObjectId} params.analysisId - analysis whose chunks to search
 * @param {string} params.queryText - job description or question text
 * @param {number} params.k - number of chunks to retrieve
 * @returns {Promise<Array<{ text: string, score: number }>>}
 */
const searchSimilarChunks = async ({ userId, analysisId, queryText, k = 5 }) => {
  const store = await getStore(getQueryEmbeddings());

  const results = await store.similaritySearchWithScore(queryText, k, {
    preFilter: {
      user: { $eq: new mongoose.Types.ObjectId(userId) },
      analysisId: { $eq: new mongoose.Types.ObjectId(analysisId) },
    },
  });

  return results.map(([doc, score]) => ({
    text: doc.pageContent,
    score: Number.isFinite(score) ? score : 0,
  }));
};

module.exports = { storeResumeChunks, searchSimilarChunks };