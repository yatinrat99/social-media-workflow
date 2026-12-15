
const express = require("express");
const router = express.Router();

const {
  submitReference,
  getReferences,
  reviewReference,
  getDesigners,
  assignDesigner
} = require("../controllers/referenceController");

const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");

router.post(
  "/:taskId",
  protect,
  authorize("sme"),
  upload.array("files", 5),
  submitReference
);

router.get(
  "/",
  protect,
  getReferences
);

router.patch(
  "/:id/review",
  protect,
  authorize("admin"),
  reviewReference
);

router.get(
  "/designers",
  protect,
  authorize("admin"),
  getDesigners
);

router.patch(
  "/assign/:taskId",
  protect,
  authorize("admin"),
  assignDesigner
);

module.exports = router;
