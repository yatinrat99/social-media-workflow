
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const mongoose = require("mongoose");
const taskRoutes = require("./routes/taskRoutes");
const referenceRoutes = require("./routes/referenceRoutes");
const path = require("path");
const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const creativeRoutes = require("./routes/creativeRoutes");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "Social Media Workflow API is running"
  });
});
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

let databaseConnection;
app.use(async (req, res, next) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      if (!databaseConnection) {
        databaseConnection = connectDB().catch(error => {
          databaseConnection = null;
          throw error;
        });
      }
      await databaseConnection;
    }
    next();
  } catch (error) {
    console.error("MongoDB request connection failed:", error.message);
    res.status(503).json({
      success: false,
      message: "Database connection unavailable"
    });
  }
});

app.use("/api/tasks", taskRoutes);
app.use("/api/references", referenceRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/creatives", creativeRoutes);

const startServer = async () => {
  try {
    await connectDB();

    const PORT = Number(process.env.PORT) || 5000;

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;
