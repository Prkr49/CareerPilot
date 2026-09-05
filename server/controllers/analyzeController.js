const mongoose = require("mongoose");
const { Document } = require("@langchain/core/documents");
const { RecursiveCharacterTextSplitter } = require("@langchain/textsplitters");
const ResumeAnalysis = require("../models/ResumeAnalysis");
const { extractPdfText } = require("../services/pdfService");
const { generateResumeAnalysis } = require("../services/geminiAnalysisService");
const {
  storeResumeChunks,
  searchSimilarChunks,
} = require("../services/vectorService");

/**
 * @route   POST /api/analyze/resume
 * @desc    Upload resume PDF -> extract text -> chunk -> embed -> store in
 *          MongoDB Atlas Vector Search -> semantic retrieval against a job
 *          description (optional).
 * @access  Private
 */
exports.uploadAndIndexResume = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ msg: "Resume PDF file is required" });
    }

    const userId = req.user;
    const fileName = req.file.originalname;
    const jobDescription = (req.body.jobDescription || "").trim();

    // 1. Extract raw text from the PDF
    const { text: resumeText, numPages } = await extractPdfText(req.file.buffer);

    if (!resumeText || resumeText.trim().length === 0) {
      return res
        .status(400)
        .json({ msg: "Could not extract any text from the PDF" });
    }

    // 2. Create the analysis document first so we can tag its vectors
    const analysis = await ResumeAnalysis.create({
      _id: new mongoose.Types.ObjectId(),
      user: userId,
      fileName,
      resumeText,
      jobDescription: jobDescription || undefined,
      status: "processing",
    });

    // 3. Chunk the resume text (overlap preserves section context)
    const splitter = new RecursiveCharacterTextSplitter({
      chunkSize: 1000,
      chunkOverlap: 200,
    });
    const chunkTexts = await splitter.splitText(resumeText);

    const docs = chunkTexts.map(
      (chunk) =>
        new Document({
          pageContent: chunk,
          metadata: {
            user: new mongoose.Types.ObjectId(userId),
            analysisId: analysis._id,
          },
        })
    );

    // 4. Embed chunks and store vectors in MongoDB Atlas
    //    (createSearchIndex / ATLAS_VECTOR_INDEX must exist first)
    await storeResumeChunks({ userId, analysisId: analysis._id, docs });

    analysis.chunks = chunkTexts.map((text) => ({ text }));

    // 5. Semantic retrieval by job description (optional)
    if (jobDescription) {
      const retrieved = await searchSimilarChunks({
        userId,
        analysisId: analysis._id,
        queryText: jobDescription,
        k: 5,
      });

      analysis.retrievedChunks = retrieved;
      analysis.status = "completed";
      await analysis.save();

      // 6. Final RAG generation step: send retrieved chunks + job description
      //    to Gemini and return a structured match analysis.
      const aiAnalysis = await generateResumeAnalysis({
        jobDescription,
        retrievedChunks: retrieved,
      });

      return res.status(201).json({
        analysisId: analysis._id,
        fileName,
        numPages,
        chunkCount: chunkTexts.length,
        retrievedChunks: retrieved,
        ...aiAnalysis,
      });
    }

    analysis.status = "completed";
    await analysis.save();

    res.status(201).json({
      analysisId: analysis._id,
      fileName,
      numPages,
      chunkCount: chunkTexts.length,
      message: "Resume indexed successfully. No job description provided.",
    });
  } catch (error) {
    console.error("Resume Analyze Error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};