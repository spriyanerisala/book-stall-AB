
import { NextResponse } from "next/server";
import connectDB from "../../../../lib/db";
import { requireAdmin } from "../../../../lib/auth";

export async function GET() {
  try {
 
    const db = await connectDB();

 
    const { error } = await requireAdmin();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 403 }
      );
    }


    const [users] = await db.execute(
      `SELECT id, name, email, role, created_at
       FROM users
       WHERE role = ?
       ORDER BY created_at DESC`,
      ["user"]
    );

    return NextResponse.json({
      success: true,
      totalUsers: users.length,
      users,
    });

  } catch (error) {
    console.error("GET ADMIN USERS ERROR:", error);

    return NextResponse.json(
      {
        message: "Unable to fetch users",
        error: error.message,
      },
      { status: 500 }
    );
  }
}
