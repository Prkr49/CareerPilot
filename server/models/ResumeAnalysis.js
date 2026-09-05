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