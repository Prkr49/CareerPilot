const mongoose = require("mongoose");
const Job = require("../models/Job");

const VALID_STATUSES = ["applied", "screening", "interview", "offer", "rejected"];

exports.addJob = async (req, res) => {
  try {
    const jobTitle = String(req.body.jobTitle || "").trim();
    const company = String(req.body.company || "").trim();
    const jobLink = req.body.jobLink ? String(req.body.jobLink).trim() : "";
    const notes = req.body.notes ? String(req.body.notes).trim() : "";
    const status = req.body.status || "applied";

    if (!jobTitle || !company) {
      return res.status(400).json({ msg: "Job title and company are required" });
    }

    if (!VALID_STATUSES.includes(status)) {
      return res.status(400).json({ msg: "Invalid application status" });
    }

    const job = new Job({
      user: req.user,
      jobTitle,
      company,
      jobLink,
      status,
      notes,
    });

    await job.save();
    res.status(201).json(job);
  } catch (error) {
    console.error("Add Job Error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.getJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ user: req.user }).sort({ appliedAt: -1 });
    res.json(jobs);
  } catch (error) {
    console.error("Get Jobs Error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.updateJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ msg: "Invalid job id" });
    }

    const updates = {};
    if (req.body.status !== undefined) {
      if (!VALID_STATUSES.includes(req.body.status)) {
        return res.status(400).json({ msg: "Invalid application status" });
      }
      updates.status = req.body.status;
    }
    if (req.body.jobTitle !== undefined) {
      const jobTitle = String(req.body.jobTitle).trim();
      if (!jobTitle) {
        return res.status(400).json({ msg: "Job title cannot be empty" });
      }
      updates.jobTitle = jobTitle;
    }
    if (req.body.company !== undefined) {
      const company = String(req.body.company).trim();
      if (!company) {
        return res.status(400).json({ msg: "Company cannot be empty" });
      }
      updates.company = company;
    }
    if (req.body.jobLink !== undefined) {
      updates.jobLink = String(req.body.jobLink).trim();
    }
    if (req.body.notes !== undefined) {
      updates.notes = String(req.body.notes).trim();
    }

    const updatedJob = await Job.findOneAndUpdate(
      { _id: req.params.id, user: req.user },
      { $set: updates },
      { new: true, runValidators: true }
    );

    if (!updatedJob) {
      return res.status(404).json({ msg: "Job not found" });
    }

    res.json(updatedJob);
  } catch (error) {
    console.error("Update Job Error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ msg: "Invalid job id" });
    }

    const deletedJob = await Job.findOneAndDelete({
      _id: req.params.id,
      user: req.user,
    });

    if (!deletedJob) {
      return res.status(404).json({ msg: "Job not found" });
    }

    res.json({ msg: "Job deleted" });
  } catch (error) {
    console.error("Delete Job Error:", error);
    res.status(500).json({ msg: "Server error" });
  }
};
