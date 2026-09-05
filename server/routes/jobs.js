const express = require("express");
const router = express.Router();
const auth = require("../middleware/auth");
const { addJob, getJobs, updateJob, deleteJob } = require("../controllers/jobController");

// Add Job
router.post("/", auth, addJob);

// Get All Jobs of User
router.get("/", auth, getJobs);

// Update Job Status
router.put("/:id", auth, updateJob);

// Delete Job
router.delete("/:id", auth, deleteJob);

module.exports = router;
