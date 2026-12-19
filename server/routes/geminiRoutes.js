const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const { askGemini } = require("../controllers/geminiController");

router.post("/ask", auth, askGemini);

module.exports = router;
