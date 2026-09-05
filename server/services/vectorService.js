const mongoose = require("mongoose");
const { MongoDBAtlasVectorSearch } = require("@langchain/mongodb");
const {
  getDocumentEmbeddings,
  getQueryEmbeddings,
} = require("./embeddingService");

const COLLECTION_NAME = process.env.ATLAS_VECTOR_COLLECTION || "resume_embeddings";
const INDEX_NAME = process.env.ATLAS_VECTOR_INDEX || "resume_vector_index";
const TEXT_KEY = "chunk";
const EMBEDDING_KEY = "embedding";

const getCollection = async () => {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB connection is not ready");
  }
  return db.collection(COLLECTION_NAME);
};

const getStore = async (embeddings) => {
  const collection = await getCollection();
  return new MongoDBAtlasVectorSearch(embeddings, {
    collection,
    indexName: INDEX_NAME,
    textKey: TEXT_KEY,
    embeddingKey: EMBEDDING_KEY,
  });
};

/**
 * Embed and store resume chunks as vectors in MongoDB Atlas.
 * Each vector document is tagged with the owning user + analysis id
 * so retrieval can be scoped per user/analysis.
 *
 * @param {string} userId - mongoose user id
 * @param {string} analysisId - mongoose analysis id
 * @param {import("@langchain/core/documents").Document[]} docs
 */
const storeResumeChunks = async ({ userId, analysisId, docs }) => {
  const store = await getStore(getDocumentEmbeddings());
  return store.addDocuments(docs);
};

/**
 * Embed a query (job description) and return the most similar resume chunks.
 *
 * @param {string} userId - owner of the vectors to search
 * @param {string} analysisId - analysis whose chunks to search
 * @param {string} queryText - job description text
 * @param {number} k - number of chunks to retrieve
 * @returns {Promise<Array<{ text: string, score: number }>>}
 */
const searchSimilarChunks = async ({ userId, analysisId, queryText, k = 5 }) => {
  const store = await getStore(getQueryEmbeddings());

  const results = await store.similaritySearchWithScore(queryText, k, {
    user: new mongoose.Types.ObjectId(userId),
    analysisId: new mongoose.Types.ObjectId(analysisId),
  });

  return results.map(([doc, score]) => ({
    text: doc.pageContent,
    score,
  }));
};

module.exports = { storeResumeChunks, searchSimilarChunks };