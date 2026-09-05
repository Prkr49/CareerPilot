import API from "../utils/api";

/**
 * Upload a resume PDF (+ optional job description) to the RAG analyzer.
 *
 * @param {FormData} formData - must contain "resume" file and optional "jobDescription" field
 * @returns {Promise<Object>} { analysisId, fileName, numPages, chunkCount, retrievedChunks?, message? }
 */
export const analyzeResume = async (formData) => {
  const res = await API.post("/analyze/resume", formData);
  return res.data;
};