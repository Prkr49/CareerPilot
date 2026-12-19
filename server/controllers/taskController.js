const mongoose = require("mongoose");
const Task = require("../models/Task");

exports.createTask = async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    const description = req.body.description
      ? String(req.body.description).trim()
      : "";

    if (!title) {
      return res.status(400).json({ msg: "Task title is required" });
    }

    const task = new Task({
      user: req.user,
      title,
      description,
    });
    await task.save();
    res.status(201).json(task);
  } catch (err) {
    console.error("Create Task Error:", err);
    res.status(500).json({ msg: "Server Error" });
  }
};

exports.getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user }).sort({ createdAt: -1 });
    res.json(tasks);
  } catch (err) {
    console.error("Get Tasks Error:", err);
    res.status(500).json({ msg: "Server Error" });
  }
};

exports.updateTask = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ msg: "Invalid task id" });
    }

    const updates = {};
    if (typeof req.body.completed === "boolean") {
      updates.completed = req.body.completed;
    } else if (req.body.title === undefined && req.body.description === undefined) {
      updates.completed = true;
    }

    if (req.body.title !== undefined) {
      const title = String(req.body.title).trim();
      if (!title) {
        return res.status(400).json({ msg: "Task title cannot be empty" });
      }
      updates.title = title;
    }

    if (req.body.description !== undefined) {
      updates.description = String(req.body.description).trim();
    }

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.user },
      { $set: updates },
      { new: true }
    );

    if (!task) {
      return res.status(404).json({ msg: "Task not found" });
    }

    res.json(task);
  } catch (err) {
    console.error("Update Task Error:", err);
    res.status(500).json({ msg: "Server Error" });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ msg: "Invalid task id" });
    }

    const deleted = await Task.findOneAndDelete({
      _id: req.params.id,
      user: req.user,
    });

    if (!deleted) {
      return res.status(404).json({ msg: "Task not found" });
    }

    res.json({ msg: "Task deleted" });
  } catch (err) {
    console.error("Delete Task Error:", err);
    res.status(500).json({ msg: "Server Error" });
  }
};
