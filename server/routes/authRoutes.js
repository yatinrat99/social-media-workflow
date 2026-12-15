
const express = require("express");
const router = express.Router();

const { login, getProfile } = require("../controllers/authController");
const { protect, authorize } = require("../middleware/authMiddleware");

router.post("/login", login);

router.get("/profile", protect, getProfile);

router.get("/admin", protect, authorize("admin"), (req, res) => {
  res.json({ success: true, message: "Welcome Admin" });
});

router.get("/sme", protect, authorize("sme"), (req, res) => {
  res.json({ success: true, message: "Welcome SME" });
});

router.get("/designer", protect, authorize("designer"), (req, res) => {
  res.json({ success: true, message: "Welcome Designer" });
});

module.exports = router;
