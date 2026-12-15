import API from "../utils/api";

/**
 * Upload a resume PDF (+ optional job description) to the RAG analyzer.
 *
 * @param {FormData} formData - "resume" file, optional "jobDescription" text
 *   and/or file (same field name)
 * @returns {Promise<Object>} skill-gap analysis with an analysisId
 */
export const analyzeResume = async (formData) => {
  const res = await API.post("/analyze/resume", formData);
  return res.data;
};

/**
 * Fetch a saved analysis by id.
 *
 * @param {string} id
 * @returns {Promise<Object>} saved skill-gap analysis
 */
export const getAnalysis = async (id) => {
  const res = await API.get(`/analyze/${id}`);
  return res.data;
};
