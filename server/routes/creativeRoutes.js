
const express = require("express");
const router = express.Router();

const {
  validateCreativeSubmission,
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
  validateCreativeSubmission,
  upload,
  submitCreative
);

router.patch(
  "/:id/review",
  protect,
  authorize("sme"),
  reviewCreative
);

router.patch(
  "/:id/admin-review",
  protect,
  authorize("admin"),
  adminReviewCreative
);
module.exports = router;
