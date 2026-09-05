const Job = require("../models/Job");

exports.addJob = async (req, res) => {
  try {
    const job = new Job({
      user: req.user,
      jobTitle: req.body.jobTitle,
      company: req.body.company,
      jobLink: req.body.jobLink,
      notes: req.body.notes
    });

    await job.save();
    res.json(job);

  } catch (error) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.getJobs = async (req, res) => {
  try {
    const jobs = await Job.find({ user: req.user });
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.updateJob = async (req, res) => {
  try {
    const updatedJob = await Job.findByIdAndUpdate(
      req.params.id,
      { status: req.body.status },
      { new: true }
    );

    res.json(updatedJob);
  } catch (error) {
    res.status(500).json({ msg: "Server error" });
  }
};

exports.deleteJob = async (req, res) => {
  try {
    await Job.findByIdAndDelete(req.params.id);
    res.json({ msg: "Job deleted" });
  } catch (error) {
    res.status(500).json({ msg: "Server error" });
  }
};
