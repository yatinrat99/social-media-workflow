
const Creative = require("../models/Creative");
const Task = require("../models/Task");
const Reference = require("../models/Reference");
const mongoose = require("mongoose");
const {
  removeUploadedFiles,
  storeUploadedFiles
} = require("../utils/uploadStorage");

const validateCreativeSubmission = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.taskId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID"
      });
    }

    const task = await Task.findOne({
      _id: req.params.taskId,
      assignedDesigner: req.user.id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Assigned task not found"
      });
    }

    if (!["Reference Approved", "SME Rejected", "Admin Rejected"].includes(task.status)) {
      return res.status(400).json({
        success: false,
        message: "Task is not ready for creative submission"
      });
    }

    const approvedReference = await Reference.exists({
      task: task._id,
      status: "Approved"
    });

    if (!approvedReference) {
      return res.status(400).json({
        success: false,
        message: "An approved reference is required before creative submission"
      });
    }

    req.creativeTask = task;
    return next();
  } catch {
    return res.status(500).json({
      success: false,
      message: "Unable to validate creative submission"
    });
  }
};

const submitCreative = async (req, res) => {
  let uploadedFiles = [];

  try {
    const task = req.creativeTask;

    if (!task) {
      return res.status(500).json({
        success: false,
        message: "Creative submission task validation is missing"
      });
    }

    const files = await storeUploadedFiles(req.files || [], "creatives");
    uploadedFiles = files;

    if (!files.length) {
      return res.status(400).json({
        success: false,
        message: "Please upload at least one creative file"
      });
    }

    const creative = await Creative.create({
      task: task._id,
      submittedBy: req.user.id,
      files
    });

    task.status = "Creative Submitted";
    await task.save();
    uploadedFiles = [];

    res.status(201).json({
      success: true,
      message: "Creative submitted successfully",
      creative
    });
  } catch (error) {
    await removeUploadedFiles(uploadedFiles);
    console.error("Creative submission failed:", error.message);
    res.status(500).json({
      success: false,
      message: error.message || "Creative submission failed"
    });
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
      .populate({
        path: "task",
        select: "title description platform deadline status assignedSME assignedDesigner",
        populate: [
          { path: "assignedSME", select: "name email" },
          { path: "assignedDesigner", select: "name email" }
        ]
      })
      .populate("submittedBy", "name email")
      .sort({ createdAt: -1 });

    res.json(creatives);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const reviewCreative = async (req, res) => {
  try {
    const { status, feedback } = req.body || {};

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({ message: "Invalid review status" });
    }

    if (
      status === "Rejected" &&
      (typeof feedback !== "string" || !feedback.trim())
    ) {
      return res.status(400).json({ message: "Rejection feedback is required" });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid creative ID" });
    }

    const creative = await Creative.findOne({
      _id: req.params.id,
      status: "Pending"
    }).populate("task");

    if (!creative || !creative.task) {
      return res.status(404).json({ message: "Pending creative not found" });
    }

    if (String(creative.task.assignedSME) !== req.user.id) {
      return res.status(403).json({ message: "Not authorized to review this creative" });
    }

    if (creative.task.status !== "Creative Submitted") {
      return res.status(400).json({ message: "Task is not ready for SME review" });
    }

    creative.status = status;
    creative.feedback = status === "Rejected" ? feedback.trim() : "";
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
    const { status, feedback } = req.body || {};

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        message: "Invalid review status"
      });
    }

    if (
      status === "Rejected" &&
      (typeof feedback !== "string" || !feedback.trim())
    ) {
      return res.status(400).json({
        message: "Rejection feedback is required"
      });
    }

    const creative = await Creative.findOne({
      _id: req.params.id,
      status: "Approved",
      adminStatus: "Pending"
    }).populate("task");

    if (!creative || !creative.task) {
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
    creative.adminFeedback = status === "Rejected" ? feedback.trim() : "";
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
  validateCreativeSubmission,
  submitCreative,
  getCreatives,
  reviewCreative,
  adminReviewCreative
};