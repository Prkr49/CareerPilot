const express = require("express");
const router = express.Router();

const {
  createChat,
  getChats,
  getChat,
  deleteChat,
  addMessage,
} = require("../controllers/chatController");

// Import your authentication middleware
const auth = require("../middleware/auth");

// Create a new chat
router.post("/", auth, createChat);

// Get all chats
router.get("/", auth, getChats);

// Get one chat
router.get("/:id", auth, getChat);

// Delete chat
router.delete("/:id", auth, deleteChat);
router.post("/:id/message", auth, addMessage);
module.exports = router;
