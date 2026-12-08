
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

    const payments = await Order.find()
      .populate("user", "name email")
      .select(
        "user totalAmount paymentMethod paymentStatus razorpayOrderId razorpayPaymentId createdAt"
      )
      .sort({ createdAt: -1 });

    const totalRevenue = payments
      .filter((p) => p.paymentStatus === "paid")
      .reduce((sum, p) => sum + p.totalAmount, 0);

    return NextResponse.json({
      success: true,
      totalPayments: payments.length,
      totalRevenue,
      payments,
    });

  } catch (error) {
    return NextResponse.json(
      { message: "Unable to fetch payments" },
      { status: 500 }
    );
  }
}
