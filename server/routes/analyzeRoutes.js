const express = require("express");
const router = express.Router();
const multer = require("multer");
const auth = require("../middleware/auth");
const {
  uploadAndIndexResume,
  getAnalyses,
  getAnalysis,
} = require("../controllers/analyzeController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB per file
  fileFilter: (req, file, cb) => {
    const extension = (file.originalname || "").split(".").pop().toLowerCase();

    if (file.fieldname === "resume") {
      if (file.mimetype === "application/pdf" || extension === "pdf") {
        return cb(null, true);
      }
      return cb(new Error("Resume must be a PDF file"));
    }

    if (
      file.mimetype === "application/pdf" ||
      ["pdf", "txt", "md"].includes(extension)
    ) {
      return cb(null, true);
    }

    cb(new Error("Only PDF, TXT and MD files are allowed"));
  },
});

// Keep req.file / req.jobDescriptionFile for the controllers while accepting
// both the resume and the job description as uploads.
const normalizeUploadedFiles = (req, res, next) => {
  req.file = req.files?.resume?.[0];
  req.jobDescriptionFile = req.files?.jobDescription?.[0];
  next();
};

// Map multer/upload errors (wrong file type, too large, missing fields)
// to a clean 400 JSON response instead of the default stack-trace response.
const uploadErrorHandler = (err, req, res, next) => {
  if (err) {
    return res.status(400).json({ msg: err.message || "Invalid file upload" });
  }
  next();
};

// List saved resume analyses for the authenticated user
router.get("/", auth, getAnalyses);

// Upload resume PDF (field "resume") + optional job description as pasted text
// ("jobDescription") and/or as a file with the same field name.
router.post(
  "/resume",
  auth,
  upload.fields([
    { name: "resume", maxCount: 1 },
    { name: "jobDescription", maxCount: 1 },
  ]),
  normalizeUploadedFiles,
  uploadAndIndexResume,
  uploadErrorHandler
);

// Get a saved analysis by id
router.get("/:id", auth, getAnalysis);

module.exports = router;
