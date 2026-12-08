import dotenv from "dotenv";
import mongoose from "mongoose";

dotenv.config({
  path: ".env.local",
});
import bcrypt from "bcryptjs";
async function createAdmin() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);

    const userSchema = new mongoose.Schema({
      name: String,
      email: String,
      password: String,
      role: String,
    });

    const User =
      mongoose.models.User ||
      mongoose.model("User", userSchema);

    const email = "admin@gmail.com";
    const existingAdmin = await User.findOne({ email });

    if (existingAdmin) {
      console.log("Admin already exists");
      return;
    }

    const hashedPassword = await bcrypt.hash(
      "admin",
      12
    );

    await User.create({
      name: "Book Stall Admin",
      email,
      password: hashedPassword,
      role: "admin",
    });

    console.log("Admin account created successfully");

  } catch (error) {
    console.error(error);
  } finally {
    await mongoose.disconnect();
  }
}

createAdmin();