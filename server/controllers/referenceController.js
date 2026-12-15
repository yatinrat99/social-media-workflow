
const Reference = require("../models/Reference");
const Task = require("../models/Task");
const User = require("../models/User");
const mongoose = require("mongoose");

const submitReference = async (req, res) => {
  try {
    const task = await Task.findOne({
      _id: req.params.taskId,
      assignedSME: req.user.id
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Assigned task not found"
      });
    }

    if (task.status !== "Pending" &&
        task.status !== "Reference Rejected") {
      return res.status(400).json({
        success: false,
        message: "Reference cannot be submitted at this stage"
      });
    }

    let materials = [];

    if (req.files) {
      materials = req.files.map(file => ({
        type: file.mimetype.startsWith("image/")
          ? "image"
          : file.mimetype.startsWith("video/")
          ? "video"
          : "pdf",
        url: `/uploads/${file.filename}`
      }));
    }

    if (req.body.links) {
      const links = JSON.parse(req.body.links);

      if (Array.isArray(links)) {
        materials.push(...links);
      }
    }

    if (!materials.length) {
      return res.status(400).json({
        success: false,
        message: "At least one reference material is required"
      });
    }

    const reference = await Reference.create({
      task: task._id,
      submittedBy: req.user.id,
      materials
    });

    task.status = "Reference Submitted";
    await task.save();

    res.status(201).json({
      success: true,
      message: "References submitted successfully",
      reference
    });

  } catch (error) {
    res.status(400).json({
      success: false,
      message: "Reference submission failed",
      error: error.message
    });
  }
};

const getReferences = async (req, res) => {
  try {
    const filter = {};

    if (req.user.role === "designer") {
      const tasks = await Task.find({
        assignedDesigner: req.user.id
      }).select("_id");

      filter.task = {
        $in: tasks.map(task => task._id)
      };
    }

    if (req.user.role === "sme") {
      filter.submittedBy = req.user.id;
    }

    if (req.query.taskId) {
      filter.task = req.query.taskId;
    }

    const references = await Reference.find(filter)
      .populate({
        path: "task",
        select: "title description status assignedSME assignedDesigner",
        populate: [
          { path: "assignedSME", select: "name email" },
          { path: "assignedDesigner", select: "name email" }
        ]
      })
      .populate("submittedBy", "name email")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      references
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const reviewReference = async (req, res) => {
  try {
    const { status, rejectionReason } = req.body || {};

    if (!["Approved", "Rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid review status"
      });
    }

    if (
      status === "Rejected" &&
      (typeof rejectionReason !== "string" || !rejectionReason.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required"
      });
    }

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reference ID"
      });
    }

    const reference = await Reference.findById(req.params.id);

    if (!reference || reference.status !== "Pending") {
      return res.status(404).json({
        success: false,
        message: "Pending reference not found"
      });
    }

    const task = await Task.findById(reference.task);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Reference task not found"
      });
    }

    reference.status = status;
    reference.rejectionReason = status === "Rejected" ? rejectionReason.trim() : "";
    reference.reviewedBy = req.user.id;
    reference.reviewedAt = new Date();

    await reference.save();

    task.status = status === "Approved"
      ? "Reference Approved"
      : "Reference Rejected";

    await task.save();

    res.json({
      success: true,
      message: `Reference ${status.toLowerCase()} successfully`,
      reference
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const getDesigners = async (req, res) => {
  try {
    const designers = await User.find({
      role: "designer"
    }).select("name email");

    res.json({
      success: true,
      designers
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

const assignDesigner = async (req, res) => {
  try {
    const { designerId } = req.body || {};

    if (
      !mongoose.isValidObjectId(req.params.taskId) ||
      !mongoose.isValidObjectId(designerId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid task and designer IDs are required"
      });
    }

    const reference = await Reference.findOne({
      task: req.params.taskId,
      status: "Approved"
    }).sort({ createdAt: -1 });

    if (!reference) {
      return res.status(400).json({
        success: false,
        message: "Task reference must be approved first"
      });
    }

    const designer = await User.findOne({
      _id: designerId,
      role: "designer"
    });

    if (!designer) {
      return res.status(404).json({
        success: false,
        message: "Designer not found"
      });
    }

    const task = await Task.findById(req.params.taskId);

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    task.assignedDesigner = designer._id;
    await task.save();
    await task.populate("assignedDesigner", "name email");

    res.json({
      success: true,
      message: "Designer assigned successfully",
      task
    });

  } catch (error) {
    res.status(500).json({
      success: false,
      message: error.message
    });
  }
};

module.exports = {
  submitReference,
  getReferences,
  reviewReference,
  getDesigners,
  assignDesigner
};
