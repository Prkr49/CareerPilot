const mongoose = require("mongoose");

const ResumeAnalysisSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    fileName: {
      type: String,
    },

    resumeText: {
      type: String,
    },

    jobDescription: {
      type: String,
    },

    jobDescriptionFileName: {
      type: String,
    },

    numPages: {
      type: Number,
    },

    chunkCount: {
      type: Number,
    },

    matchScore: {
      type: Number,
    },

    matchingSkills: [String],

    missingSkills: [String],

    resumeImprovements: [String],

    interviewTopics: [String],

    chunks: [
      {
        text: { type: String },
      },
    ],

    retrievedChunks: [
      {
        text: { type: String },
        score: { type: Number },
      },
    ],

    retrievalMode: {
      type: String,
      enum: ["atlas", "fallback"],
      default: "atlas",
    },

    status: {
      type: String,
      enum: ["processing", "completed", "failed"],
      default: "completed",
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model("ResumeAnalysis", ResumeAnalysisSchema);