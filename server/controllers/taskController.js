const Task = require("../models/Task");

exports.createTask = async (req, res) => {
  try {
    const task = new Task({
      user: req.user,
      title: req.body.title,
      description: req.body.description
    });
    await task.save();
    res.json(task);
  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
};

exports.getTasks = async (req, res) => {
  try {
    const tasks = await Task.find({ user: req.user });
    res.json(tasks);
  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
};

exports.updateTask = async (req, res) => {
  try {
    const task = await Task.findByIdAndUpdate(
      req.params.id,
      { completed: true },
      { new: true }
    );
    res.json(task);
  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
};

exports.deleteTask = async (req, res) => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ msg: "Task deleted" });
  } catch (err) {
    res.status(500).json({ msg: "Server Error" });
  }
};
