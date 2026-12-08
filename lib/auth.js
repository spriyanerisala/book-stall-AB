
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import connectDB from "./db";

export function createToken(userId) {
  return jwt.sign(
    { userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
}

export async function getCurrentUser() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;

    if (!token) {
      return null;
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    const db = await connectDB();

    const [rows] = await db.execute(
      `SELECT id, name, email, role, created_at
       FROM users
       WHERE id = ?`,
      [decoded.userId]
    );

    if (rows.length === 0) {
      return null;
    }

    return rows[0];

  } catch (error) {
    console.error("Get Current User Error:", error);
    return null;
  }
}

export async function requireAuth() {
  const user = await getCurrentUser();

  if (!user) {
    return {
      user: null,
      error: "Unauthorized. Please login",
    };
  }

  return {
    user,
    error: null,
  };
}

export async function requireAdmin() {
  const result = await requireAuth();

  if (result.error) {
    return result;
  }

  if (result.user.role !== "admin") {
    return {
      user: null,
      error: "Admin access required",
    };
  }

  return {
    user: result.user,
    error: null,
  };
}
