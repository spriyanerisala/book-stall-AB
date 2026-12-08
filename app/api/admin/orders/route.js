
import { NextResponse } from "next/server";
import connectDB from "../../../../lib/db";
import Order from "../../../../models/Order";
import { requireAdmin } from "../../../../lib/auth";

export async function GET() {
  try {
    await connectDB();

    const { error } = await requireAdmin();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 403 }
      );
    }

    const orders = await Order.find()
      .populate("user", "name email")
      .populate("items.book", "title author image")
      .sort({ createdAt: -1 });

    return NextResponse.json({
      success: true,
      totalOrders: orders.length,
      orders,
    });

  } catch (error) {
    return NextResponse.json(
      { message: "Unable to fetch orders" },
      { status: 500 }
    );
  }
}
