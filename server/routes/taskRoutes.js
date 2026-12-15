
const express = require("express");
const router = express.Router();

const {
  createTask,
  getTasks,
  getSMEs
} = require("../controllers/taskController");

const { protect, authorize } = require("../middleware/authMiddleware");

router.get("/", protect, getTasks);

router.post("/", protect, authorize("admin"), createTask);

router.get("/smes", protect, authorize("admin"), getSMEs);

module.exports = router;
