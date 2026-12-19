const express = require("express");
require("dotenv").config();
const connectDB = require("./config/db");
const cors = require("cors");
const app = express();

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((origin) => origin.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin.replace(/\/+$/, ""))) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "2mb" }));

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

// JSON 404 handler for unknown API routes
app.use("/api", (req, res) => {
  res.status(404).json({ msg: "API route not found" });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Unhandled Server Error:", err.message);
  if (err.message === "Not allowed by CORS") {
    return res.status(403).json({ msg: err.message });
  }
  res.status(err.status || 500).json({ msg: err.message || "Server error" });
});

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  if (!process.env.JWT_SECRET) {
    console.warn("Warning: JWT_SECRET is not set in server/.env");
  }
  await connectDB();
  app.listen(PORT, () => {
    console.log(`Server started on port ${PORT}`);
  });
};

startServer();
