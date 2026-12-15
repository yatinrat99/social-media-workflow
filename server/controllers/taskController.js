
const Task = require("../models/Task");
const User = require("../models/User");

const createTask = async (req, res) => {
  try {
    const { title, description, platform, deadline, assignedSME } = req.body;

    if (!title || !description || !deadline || !assignedSME) {
      return res.status(400).json({
        success: false,
        message: "All required fields must be provided"
      });
    }

    const sme = await User.findOne({
      _id: assignedSME,
      role: "sme"
    });

    if (!sme) {
      return res.status(404).json({
        success: false,
        message: "Valid SME not found"
      });
    }

    const task = await Task.create({
      title,
      description,
      platform,
      deadline,
      assignedSME
    });

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      task
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to create task",
      error: error.message
    });
  }
};

const getTasks = async (req, res) => {
  try {
    let filter = {};

    if (req.user.role === "sme") {
      filter.assignedSME = req.user.id;
    } else if (req.user.role === "designer") {
      filter.assignedDesigner = req.user.id;
    }

    const tasks = await Task.find(filter)
      .populate("assignedSME", "name email")
      .populate("assignedDesigner", "name email")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: tasks.length,
      tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch tasks",
      error: error.message
    });
  }
};

const getSMEs = async (req, res) => {
  try {
    const smes = await User.find({ role: "sme" }).select("name email");

    res.status(200).json({
      success: true,
      smes
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Failed to fetch SMEs"
    });
  }
};

module.exports = { createTask, getTasks, getSMEs };
