
const mongoose = require("mongoose");

const creativeSchema = new mongoose.Schema(
  {
    task: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Task",
      required: true
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },
    files: [
      {
        url: {
          type: String,
          required: true
        },
        type: {
          type: String,
          enum: ["image", "video", "pdf"],
          required: true
        }
      }
    ],
    status: {
      type: String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending"
    },
    feedback: {
      type: String,
      default: ""
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },
    reviewedAt: {
      type: Date,
      default: null
    },
    adminStatus: {
  type: String,
  enum: ["Pending", "Approved", "Rejected"],
  default: "Pending"
},
adminFeedback: {
  type: String,
  default: ""
},
adminReviewedBy: {
  type: mongoose.Schema.Types.ObjectId,
  ref: "User",
  default: null
},
adminReviewedAt: {
  type: Date,
  default: null
}
  },
  { timestamps: true }
);

module.exports = mongoose.model("Creative", creativeSchema);
