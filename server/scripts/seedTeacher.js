require("dotenv").config({ quiet: true });

const mongoose = require("mongoose");
const { connectDB } = require("../config/db");
const User = require("../models/User");

async function seedTeacher() {
  const { SEED_TEACHER_NAME, SEED_TEACHER_EMAIL, SEED_TEACHER_PASSWORD } = process.env;

  if (!SEED_TEACHER_NAME || !SEED_TEACHER_EMAIL || !SEED_TEACHER_PASSWORD) {
    throw new Error(
      "Set SEED_TEACHER_NAME, SEED_TEACHER_EMAIL and SEED_TEACHER_PASSWORD in server/.env"
    );
  }

  await connectDB(process.env.MONGO_URI);

  const email = SEED_TEACHER_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    console.log(`An account for ${email} already exists with role "${existing.role}". No changes made.`);
    return;
  }

  await User.create({
    name: SEED_TEACHER_NAME,
    email,
    password: SEED_TEACHER_PASSWORD,
    role: "teacher",
  });

  console.log(`Teacher account created for ${email}`);
}

seedTeacher()
  .catch(function onSeedError(error) {
    console.error(`Seeding failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(function closeConnection() {
    return mongoose.disconnect();
  });
