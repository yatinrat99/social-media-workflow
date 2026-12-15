
const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true
    },
    description: {
      type: String,
      required: true
    },
    platform: {
      type: String,
      enum: ["Instagram", "Facebook", "LinkedIn", "YouTube", "Other"],
      default: "Instagram"
    },
    deadline: {
      type: Date,
      required: true
    },
    assignedSME: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    assignedDesigner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    status: {
      type: String,
      enum: [
        "Pending",
        "Reference Submitted",
        "Reference Rejected",
        "Reference Approved",
        "Creative Submitted",
        "SME Rejected",
        "Admin Review",
        "Admin Rejected",
        "Completed"
      ],
      default: "Pending"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Task", taskSchema);
