const path = require("path");
const mongoose = require("mongoose");
const { Document } = require("@langchain/core/documents");
const { RecursiveCharacterTextSplitter } = require("@langchain/textsplitters");
const ResumeAnalysis = require("../models/ResumeAnalysis");
const { extractPdfText, extractUploadText } = require("../services/pdfService");
const { generateResumeAnalysis } = require("../services/geminiAnalysisService");
const {
  storeResumeChunks,
  searchSimilarChunks,
} = require("../services/vectorService");

/**
 * @route   POST /api/analyze/resume
 * @desc    Upload resume PDF -> extract text -> chunk -> embed -> store in
 *          MongoDB Atlas Vector Search -> semantic retrieval against a job
 *          description (pasted or uploaded) -> Gemini structured analysis.
 * @access  Private
 */
exports.uploadAndIndexResume = async (req, res) => {
  let analysis;

  try {
    const resumeFile = req.file || req.files?.resume?.[0];
    const jdFile = req.jobDescriptionFile || req.files?.jobDescription?.[0];

    if (!resumeFile) {
      return res.status(400).json({ msg: "Resume PDF file is required" });
    }

    const resumeExt = path.extname(resumeFile.originalname || "").toLowerCase();
    if (resumeFile.mimetype !== "application/pdf" && resumeExt !== ".pdf") {
      return res.status(400).json({ msg: "Resume file must be a PDF" });
    }

    const userId = req.user;
    const fileName = resumeFile.originalname;

    // A job description can be pasted, uploaded, or both.
    const pastedJobDescription = (req.body.jobDescription || "").trim();
    const jdFileText = jdFile ? (await extractUploadText(jdFile)).trim() : "";
    const jobDescription = [pastedJobDescription, jdFileText]
      .filter(Boolean)
      .join("\n\n");

    // 1. Extract raw text from the PDF
    const { text: resumeText, numPages } = await extractPdfText(resumeFile.buffer);

    if (!resumeText || resumeText.trim().length === 0) {
      return res
        .status(400)
        .json({ msg: "Could not extract any text from the PDF" });
    }

    // 2. Create the analysis document first so we can tag its vectors
    analysis = await ResumeAnalysis.create({
      _id: new mongoose.Types.ObjectId(),
      user: userId,
      fileName,
      jobDescriptionFileName: jdFile?.originalname,
      jobDescription: jobDescription || undefined,
      numPages,
      resumeText,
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
    let retrievalMode = "atlas";
    try {
      await storeResumeChunks({ userId, analysisId: analysis._id, docs });
    } catch (vectorError) {
      if (!process.env.GEMINI_API_KEY) {
        throw vectorError;
      }
      console.warn(
        "Atlas vector indexing unavailable, falling back to stored resume chunks:",
        vectorError.message
      );
      retrievalMode = "fallback";
    }

    analysis.chunks = chunkTexts.map((text) => ({ text }));
    analysis.chunkCount = chunkTexts.length;
    analysis.retrievalMode = retrievalMode;

    // 5. Semantic retrieval by job description (optional)
    if (jobDescription) {
      let retrieved = [];

      if (retrievalMode === "atlas") {
        try {
          retrieved = await searchSimilarChunks({
            userId,
            analysisId: analysis._id,
            queryText: jobDescription,
            k: 5,
          });
        } catch (searchError) {
          console.warn(
            "Atlas vector search unavailable, falling back to stored resume chunks:",
            searchError.message
          );
          retrievalMode = "fallback";
          analysis.retrievalMode = retrievalMode;
        }
      }

      if (retrieved.length === 0) {
        retrievalMode = "fallback";
        analysis.retrievalMode = retrievalMode;
        retrieved = chunkTexts.slice(0, 5).map((text) => ({
          text,
          score: 0,
        }));
      }

      analysis.retrievedChunks = retrieved;

      // 6. Final RAG generation step: send retrieved chunks + job description
      //    to Gemini and return a structured skill-gap analysis.
      const aiAnalysis = await generateResumeAnalysis({
        jobDescription,
        retrievedChunks: retrieved,
      });

      Object.assign(analysis, aiAnalysis, { status: "completed" });
      await analysis.save();

      return res.status(201).json({
        analysisId: analysis._id,
        fileName,
        jobDescriptionFileName: jdFile?.originalname,
        numPages,
        chunkCount: chunkTexts.length,
        retrievalMode,
        retrievedChunks: retrieved,
        ...aiAnalysis,
      });
    }

    analysis.status = "completed";
    await analysis.save();

    res.status(201).json({
      analysisId: analysis._id,
      fileName,
      jobDescriptionFileName: jdFile?.originalname,
      numPages,
      chunkCount: chunkTexts.length,
      retrievalMode,
      message: "Resume indexed successfully. No job description provided.",
    });
  } catch (error) {
    console.error("Resume Analyze Error:", error);

    if (analysis?._id) {
      analysis.status = "failed";
      try {
        await analysis.save();
      } catch (saveError) {
        console.error("Failed to mark analysis as failed:", saveError);
      }
    }

    const message =
      error.message && error.message.includes("GEMINI_API_KEY")
        ? error.message
        : error.message && error.message.includes("embeddings")
          ? error.message
          : error.message && error.message.includes("unparseable")
            ? error.message
            : "Failed to analyze resume";

    res.status(500).json({ msg: message });
  }
};

/**
 * @route   GET /api/analyze
 * @desc    List saved resume analyses for the authenticated user.
 * @access  Private
 */
exports.getAnalyses = async (req, res) => {
  try {
    const analyses = await ResumeAnalysis.find({ user: req.user })
      .select("-resumeText -chunks")
      .sort({ createdAt: -1 });

    res.json(
      analyses.map((analysis) => ({
        analysisId: analysis._id,
        ...analysis.toObject(),
      }))
    );
  } catch (error) {
    console.error("Get Analyses Error:", error);
    res.status(500).json({ msg: "Failed to fetch analyses" });
  }
};

/**
 * @route   GET /api/analyze/:id
 * @desc    Get a saved skill-gap analysis (excluding the raw resume text).
 * @access  Private
 */
exports.getAnalysis = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ msg: "Invalid analysis id" });
    }

    const analysis = await ResumeAnalysis.findOne({
      _id: req.params.id,
      user: req.user,
    }).select("-resumeText -chunks");

    if (!analysis) {
      return res.status(404).json({ msg: "Analysis not found" });
    }

    res.json({ analysisId: analysis._id, ...analysis.toObject() });
  } catch (error) {
    console.error(error);
    res.status(500).json({ msg: "Failed to fetch analysis" });
  }
};
