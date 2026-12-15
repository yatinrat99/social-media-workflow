
require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const User = require("./models/User");
const connectDB = require("./config/db");

const users = [
  {
    name: "Admin",
    email: "admin@test.com",
    password: "Admin@123",
    role: "admin"
  },
  {
    name: "Social Media Executive",
    email: "sme@test.com",
    password: "Sme@123",
    role: "sme"
  },
  {
    name: "Designer",
    email: "des@test.com",
    password: "Des@123",
    role: "designer"
  }
];

const seedUsers = async () => {
  try {
    await connectDB();

    for (const user of users) {
      const email = user.email.trim().toLowerCase();
      const hashedPassword = await bcrypt.hash(user.password, 10);
      const result = await User.updateOne(
        { email },
        {
          $set: {
            name: user.name,
            email,
            password: hashedPassword,
            role: user.role
          }
        },
        { upsert: true, runValidators: true }
      );

      console.log(
        `${user.role} ${result.upsertedCount ? "created" : "updated"} successfully`
      );
    }

    console.log("Seed completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Seed Error:", error.message);
    process.exit(1);
  }
};

seedUsers();
