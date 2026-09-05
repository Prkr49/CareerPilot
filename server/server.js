const express = require("express");
require("dotenv").config();
const connectDB = require("./config/db");
const cors = require("cors");
const app = express();

connectDB();

app.use(cors());
app.use(express.json());

app.use("/api/jobs", require("./routes/jobs"));
app.use("/api/tasks", require("./routes/tasks"));
app.use("/api/auth", require("./routes/auth"));
app.use("/api/chat", require("./routes/chatRoutes"));
app.use("/api/gemini", require("./routes/geminiRoutes"));
app.use("/api/analyze", require("./routes/analyzeRoutes"));

app.get("/", (req, res) => {
  res.send("server is running");
});
app.get("/welcome", (req, res) => {
  res.json({
    message: "Welcome to the CareerPilot Api!",
  });
});
app.get("/hello", (req, res) => {
  res.send("CareerPilot API is running successfully.");
});
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`Server started on port ${PORT}`);
});
