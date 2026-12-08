
import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import connectDB from "../../../../lib/db";

export async function POST(request) {
  try {
    const { name, email, password } = await request.json();

    if (!name || !email || !password) {
      return NextResponse.json(
        { message: "All fields are required" },
        { status: 400 }
      );
    }

    if (password.length < 3) {
      return NextResponse.json(
        { message: "Password must contain at least 6 characters" },
        { status: 400 }
      );
    }

    const db = await connectDB();

    const [existingUsers] = await db.execute(
      "SELECT id FROM users WHERE email = ?",
      [email.trim().toLowerCase()]
    );

    if (existingUsers.length > 0) {
      return NextResponse.json(
        { message: "Email already registered" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const [result] = await db.execute(
      `INSERT INTO users (name, email, password, role)
       VALUES (?, ?, ?, 'user')`,
      [
        name.trim(),
        email.trim().toLowerCase(),
        hashedPassword,
      ]
    );

    return NextResponse.json(
      {
        message: "Registration successful",
        user: {
          id: result.insertId,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          role: "user",
        },
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Registration Error:", error);

    return NextResponse.json(
      { message: "Registration failed" },
      { status: 500 }
    );
  }
}
