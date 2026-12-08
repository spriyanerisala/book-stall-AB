
import { NextResponse } from "next/server";
import crypto from "crypto";
import connectDB from "../../../../lib/db";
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

    const {
      orderId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = await request.json();

    if (
      !orderId ||
      !razorpay_order_id ||
      !razorpay_payment_id ||
      !razorpay_signature
    ) {
      return NextResponse.json(
        { message: "Missing payment details" },
        { status: 400 }
      );
    }

    const generatedSignature = crypto
      .createHmac(
        "sha256",
        process.env.RAZORPAY_KEY_SECRET
      )
      .update(
        `${razorpay_order_id}|${razorpay_payment_id}`
      )
      .digest("hex");

    const signatureBuffer = Buffer.from(
      generatedSignature,
      "hex"
    );

    const receivedBuffer = Buffer.from(
      razorpay_signature,
      "hex"
    );

    if (
      signatureBuffer.length !== receivedBuffer.length ||
      !crypto.timingSafeEqual(
        signatureBuffer,
        receivedBuffer
      )
    ) {
      return NextResponse.json(
        { message: "Payment verification failed" },
        { status: 400 }
      );
    }

    // Verify payment directly with Razorpay

    const paymentResponse = await fetch(
      `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpay_payment_id)}`,
      {
        headers: {
          Authorization:
            "Basic " +
            Buffer.from(
              `${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`
            ).toString("base64"),
        },
        cache: "no-store",
      }
    );

    if (!paymentResponse.ok) {
      return NextResponse.json(
        { message: "Unable to verify payment with Razorpay" },
        { status: 502 }
      );
    }

    const payment = await paymentResponse.json();

    const db = await connectDB();

    connection = await db.getConnection();

    await connection.beginTransaction();

    // Lock order row to prevent duplicate verification

    const [orders] = await connection.execute(
      `SELECT *
       FROM orders
       WHERE id = ? AND user_id = ?
       FOR UPDATE`,
      [orderId, user.id]
    );

    if (!orders.length) {
      await connection.rollback();

      return NextResponse.json(
        { message: "Order not found" },
        { status: 404 }
      );
    }

    const order = orders[0];

    if (order.payment_status === "paid") {
      await connection.commit();

      return NextResponse.json({
        message: "Payment already verified",
        order,
      });
    }

    if (
      order.razorpay_order_id !== razorpay_order_id ||
      payment.order_id !== razorpay_order_id ||
      payment.status !== "captured" ||
      payment.amount !== Math.round(
        Number(order.total_amount) * 100
      ) ||
      payment.currency !== "INR"
    ) {
      await connection.rollback();

      return NextResponse.json(
        {
          message: "Payment is not captured or amount is invalid",
        },
        { status: 400 }
      );
    }

    // Fetch ordered books

    const [items] = await connection.execute(
      `SELECT book_id, quantity
       FROM order_items
       WHERE order_id = ?`,
      [orderId]
    );

    // Reduce stock

    for (const item of items) {
      const [result] = await connection.execute(
        `UPDATE books
         SET stock = stock - ?
         WHERE id = ?
         AND isActive = 1
         AND stock >= ?`,
        [
          item.quantity,
          item.book_id,
          item.quantity,
        ]
      );

      if (result.affectedRows !== 1) {
        throw new Error(
          "Stock unavailable. Contact support for payment resolution."
        );
      }
    }

    // Update order payment and status

    await connection.execute(
      `UPDATE orders
       SET
         payment_status = 'paid',
         order_status = 'confirmed',
         razorpay_payment_id = ?
       WHERE id = ?`,
      [razorpay_payment_id, orderId]
    );

    // Clear user's cart

    await connection.execute(
      `DELETE FROM cart_items
       WHERE user_id = ?`,
      [user.id]
    );

    await connection.commit();

    return NextResponse.json({
      message: "Payment verified successfully",
      orderId,
      paymentStatus: "paid",
      orderStatus: "confirmed",
    });

  } catch (err) {
    if (connection) {
      await connection.rollback();
    }

    console.error("Verify Payment Error:", err);

    return NextResponse.json(
      {
        message: "Payment verification failed",
      },
      { status: 500 }
    );

  } finally {
    if (connection) connection.release();
  }
}
