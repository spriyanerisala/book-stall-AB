
import { NextResponse } from "next/server";
import { requireAuth, requireAdmin } from "../../../../lib/auth";
import Order from "../../../../models/Order";

export async function GET(request, { params }) {
  try {
    const { user, error } = await requireAuth();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 401 }
      );
    }

    const { id } = await params;

    if (!Number.isInteger(Number(id)) || Number(id) < 1) {
      return NextResponse.json(
        { message: "Invalid order ID" },
        { status: 400 }
      );
    }

    const order = await Order.findById(Number(id));

    if (!order) {
      return NextResponse.json(
        { message: "Order not found" },
        { status: 404 }
      );
    }

    if (
      user.role !== "admin" &&
      Number(order.user_id) !== Number(user.id)
    ) {
      return NextResponse.json(
        { message: "Access denied" },
        { status: 403 }
      );
    }

    return NextResponse.json({ order });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { message: "Unable to fetch order" },
      { status: 500 }
    );
  }
}


// ================= ADMIN UPDATE STATUS =================

export async function PUT(request, { params }) {
  try {
    const { error } = await requireAdmin();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 403 }
      );
    }

    const { id } = await params;
    const { orderStatus } = await request.json();

    const allowedStatuses = [
      "confirmed",
      "shipped",
      "delivered",
      "cancelled",
    ];

    if (!allowedStatuses.includes(orderStatus)) {
      return NextResponse.json(
        { message: "Invalid order status" },
        { status: 400 }
      );
    }

    const order = await Order.findById(Number(id));

    if (!order) {
      return NextResponse.json(
        { message: "Order not found" },
        { status: 404 }
      );
    }

    if (order.payment_status !== "paid") {
      return NextResponse.json(
        { message: "Only paid orders can be processed" },
        { status: 400 }
      );
    }

    if (
      order.order_status === "delivered" ||
      order.order_status === "cancelled"
    ) {
      return NextResponse.json(
        { message: "This order cannot be updated" },
        { status: 400 }
      );
    }

    await Order.updateStatus(Number(id), orderStatus);

    return NextResponse.json({
      message: "Order status updated",
    });

  } catch (error) {
    console.error(error);

    return NextResponse.json(
      { message: "Unable to update order" },
      { status: 500 }
    );
  }
}
