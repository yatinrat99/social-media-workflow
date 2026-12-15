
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
      const existingUser = await User.findOne({
        email: user.email
      });

      if (!existingUser) {
        const hashedPassword = await bcrypt.hash(
          user.password,
          10
        );

        await User.create({
          ...user,
          password: hashedPassword
        });

        console.log(`${user.role} created successfully`);
      } else {
        console.log(`${user.role} already exists`);
      }
    }

    console.log("Seed completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Seed Error:", error.message);
    process.exit(1);
  }
};

seedUsers();
