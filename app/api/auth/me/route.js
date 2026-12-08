
import { NextResponse } from "next/server";
import { requireAuth } from "../../../../lib/auth";

export async function GET() {
  const { user, error } = await requireAuth();

  if (error) {
    return NextResponse.json(
      { message: error },
      { status: 401 }
    );
  }

  return NextResponse.json({ user });
}
