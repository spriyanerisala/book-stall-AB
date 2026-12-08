
import { NextResponse } from "next/server";
import connectDB from "../../../../lib/db";
import razorpay from "../../../../lib/razorpay";
import { requireAuth } from "../../../../lib/auth";

export async function POST(request) {
  let connection;

  try {
    const { user, error } = await requireAuth();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 401 }
      );
    }

    const { shippingAddress } = await request.json();

    const requiredFields = [
      "fullName",
      "phone",
      "address",
      "city",
      "state",
      "pincode",
    ];

    if (
      !shippingAddress ||
      requiredFields.some(
        (field) =>
          typeof shippingAddress[field] !== "string" ||
          !shippingAddress[field].trim()
      )
    ) {
      return NextResponse.json(
        { message: "Complete shipping address is required" },
        { status: 400 }
      );
    }

    const db = await connectDB();

    const [items] = await db.execute(
      `SELECT
        c.book_id,
        c.quantity,
        b.title,
        b.price,
        b.stock,
        b.isActive
       FROM cart_items c
       JOIN books b ON c.book_id = b.id
       WHERE c.user_id = ?`,
      [user.id]
    );

    if (!items.length) {
      return NextResponse.json(
        { message: "Your cart is empty" },
        { status: 400 }
      );
    }

    let totalAmount = 0;

    for (const item of items) {
      if (!item.isActive || item.stock < item.quantity) {
        return NextResponse.json(
          { message: `${item.title} is unavailable or out of stock` },
          { status: 400 }
        );
      }

      totalAmount += Number(item.price) * item.quantity;
    }

    const razorpayOrder = await razorpay.orders.create({
      amount: Math.round(totalAmount * 100),
      currency: "INR",
      receipt: `book_${Date.now()}`,
    });

    connection = await db.getConnection();

    await connection.beginTransaction();

    const [orderResult] = await connection.execute(
      `INSERT INTO orders
      (
        user_id,
        total_amount,
        full_name,
        phone,
        address,
        city,
        state,
        pincode,
        payment_method,
        payment_status,
        order_status,
        razorpay_order_id
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        user.id,
        totalAmount,
        shippingAddress.fullName.trim(),
        shippingAddress.phone.trim(),
        shippingAddress.address.trim(),
        shippingAddress.city.trim(),
        shippingAddress.state.trim(),
        shippingAddress.pincode.trim(),
        "razorpay",
        "pending",
        "pending",
        razorpayOrder.id,
      ]
    );

    const orderId = orderResult.insertId;

    for (const item of items) {
      await connection.execute(
        `INSERT INTO order_items
        (order_id, book_id, title, price, quantity)
        VALUES (?, ?, ?, ?, ?)`,
        [
          orderId,
          item.book_id,
          item.title,
          item.price,
          item.quantity,
        ]
      );
    }

    await connection.commit();

    return NextResponse.json({
      message: "Payment Order Created",
      orderId,
      razorpayOrderId: razorpayOrder.id,
      amount: razorpayOrder.amount,
      currency: razorpayOrder.currency,
      key: process.env.RAZORPAY_KEY_ID,
    });

  } catch (err) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Create Payment Order Error:", err);

    return NextResponse.json(
      { message: "Unable to create payment order" },
      { status: 500 }
    );

  } finally {
    if (connection) connection.release();
  }
}
