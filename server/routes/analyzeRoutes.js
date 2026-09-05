const express = require("express");
const router = express.Router();
const multer = require("multer");
const auth = require("../middleware/auth");
const { uploadAndIndexResume } = require("../controllers/analyzeController");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype === "application/pdf") {
      cb(null, true);
    } else {
      cb(new Error("Only PDF files are allowed"));
    }
  },
});

// Map multer/upload errors (wrong file type, too large, missing fields)
// to a clean 400 JSON response instead of the default stack-trace response.
const uploadErrorHandler = (err, req, res, next) => {
  if (err) {
    return res.status(400).json({ msg: err.message || "Invalid file upload" });
  }
  next();
};

// Upload resume PDF (multipart, field "resume") + optional "jobDescription"
router.post(
  "/resume",
  auth,
  upload.single("resume"),
  uploadAndIndexResume,
  uploadErrorHandler
);

module.exports = router;