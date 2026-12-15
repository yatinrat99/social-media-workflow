
const express = require("express");
const router = express.Router();

const {
  submitCreative,
  getCreatives,
  reviewCreative,
  adminReviewCreative
} = require("../controllers/creativeController");

const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../middleware/creativeUploadMiddleware");

router.get("/", protect, getCreatives);

router.post(
  "/:taskId",
  protect,
  authorize("designer"),
  upload.array("files", 5),
  submitCreative
);

router.patch(
  "/:id/admin-review",
  protect,
  authorize("admin"),
  adminReviewCreative
);
module.exports = router;
