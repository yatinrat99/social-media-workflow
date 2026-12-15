
const Creative = require("../models/Creative");
const Task = require("../models/Task");

const submitCreative = async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.taskId,
      assignedDesigner: req.user.id
    });

    if (!task) {
      return res.status(404).json({ message: "Assigned task not found" });
    }

    if (!["Reference Approved", "SME Rejected", "Admin Rejected"].includes(task.status)) {
      return res.status(400).json({ message: "Task is not ready for creative submission" });
    }

    const files = (req.files || []).map(file => ({
      url: `/uploads/${file.filename}`,
      type: file.mimetype.startsWith("image/")
        ? "image"
        : file.mimetype.startsWith("video/")
          ? "video"
          : "pdf"
    }));

    if (!files.length) {
      return res.status(400).json({ message: "Please upload at least one creative file" });
    }

    const creative = await Creative.create({
      task: task._id,
      submittedBy: req.user.id,
      files
    });

    task.status = "Creative Submitted";
    await task.save();

    res.status(201).json({
      message: "Creative submitted successfully",
      creative
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getCreatives = async (req, res) => {
  try {
    let taskFilter = {};

    if (req.user.role === "designer") {
      taskFilter.assignedDesigner = req.user.id;
    } else if (req.user.role === "sme") {
      taskFilter.assignedSME = req.user.id;
    }

    const tasks = await Task.find(taskFilter).select("_id");

    const creatives = await Creative.find({
      task: { $in: tasks.map(task => task._id) }
    })
      .populate("task", "title status assignedSME assignedDesigner")
      .populate("submittedBy", "name email")
      .sort({ createdAt: -1 });

    res.json(creatives);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const reviewCreative = async (req, res) => {
  try {
    const { status, feedback } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid review status" });
    }

    if (status === "Rejected" && !feedback?.trim()) {
      return res.status(400).json({ message: "Rejection feedback is required" });
    }

    const creative = await Creative.findOne({
      _id: req.params.id,
      status: "Pending"
    }).populate("task");

    if (!creative) {
      return res.status(404).json({ message: "Pending creative not found" });
    }

    if (String(creative.task.assignedSME) !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to review this creative" });
    }

    creative.status = status;
    creative.feedback = feedback || "";
    creative.reviewedBy = req.user.id;
    creative.reviewedAt = new Date();

    await creative.save();

    creative.task.status = status === "Approved"
      ? "Admin Review"
      : "SME Rejected";

    await creative.task.save();

    res.json({
      message: `Creative ${status.toLowerCase()} successfully`,
      creative
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const adminReviewCreative = async (req, res) => {
  try {
    const { status, feedback } = req.body;

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid review status"
      });
    }

    if (status === "Rejected" && !feedback?.trim()) {
      return res.status(400).json({
        message: "Rejection feedback is required"
      });
    }

    const creative = await Creative.findOne({
      _id: req.params.id,
      status: "Approved",
      adminStatus: "Pending"
    }).populate("task");

    if (!creative) {
      return res.status(404).json({
        message: "SME approved creative not found"
      });
    }

    if (creative.task.status !== "Admin Review") {
      return res.status(400).json({
        message: "Task is not ready for admin review"
      });
    }

    creative.adminStatus = status;
    creative.adminFeedback = feedback || "";
    creative.adminReviewedBy = req.user.id;
    creative.adminReviewedAt = new Date();

    await creative.save();

    creative.task.status = status === "Approved"
      ? "Completed"
      : "Admin Rejected";

    await creative.task.save();

    res.json({
      message: `Creative ${status.toLowerCase()} by admin successfully`,
      creative
    });
  } catch (error) {
    res.status(500).json({
      message: error.message
    });
  }
};

module.exports = {
  submitCreative,
  getCreatives,
  reviewCreative,
  adminReviewCreative
};