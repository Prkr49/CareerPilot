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
 *          description (pasted or uploaded).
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
    //    (createSearchIndex / ATLAS_VECTOR_INDEX must exist first)
    await storeResumeChunks({ userId, analysisId: analysis._id, docs });

    analysis.chunks = chunkTexts.map((text) => ({ text }));
    analysis.chunkCount = chunkTexts.length;

    // 5. Semantic retrieval by job description (optional)
    if (jobDescription) {
      const retrieved = await searchSimilarChunks({
        userId,
        analysisId: analysis._id,
        queryText: jobDescription,
        k: 5,
      });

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

    res.status(500).json({ msg: "Server error" });
  }
};

/**
 * @route   GET /api/analyze/:id
 * @desc    Get a saved skill-gap analysis (excluding the raw resume text).
 * @access  Private
 */
exports.getAnalysis = async (req, res) => {
  try {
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
