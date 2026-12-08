
import { NextResponse } from "next/server";
import connectDB from "../../../lib/db";
import { requireAuth } from "../../../lib/auth";

export async function GET() {
  try {
    
    const { user, error } = await requireAuth();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 401 }
      );
    }

    const db = await connectDB();

    let query = `
      SELECT
        o.id,
        o.user_id,
        o.total_amount,
        o.full_name,
        o.phone,
        o.address,
        o.city,
        o.state,
        o.pincode,
        o.payment_method,
        o.payment_status,
        o.order_status,

        -- Razorpay IDs
        o.razorpay_order_id,
        o.razorpay_payment_id,

        o.created_at,

        oi.id AS item_id,
        oi.book_id,
        oi.title AS item_title,
        oi.price AS item_price,
        oi.quantity

      FROM orders AS o

      LEFT JOIN order_items AS oi
        ON o.id = oi.order_id
    `;

    const params = [];

    // Admin: fetch all orders
    // User: fetch only their orders
    if (user.role !== "admin") {
      query += ` WHERE o.user_id = ?`;
      params.push(user.id);
    }

    query += ` ORDER BY o.created_at DESC, oi.id ASC`;

    const [rows] = await db.execute(query, params);

    const orderMap = new Map();

    for (const row of rows) {
      if (!orderMap.has(row.id)) {
        orderMap.set(row.id, {
          id: row.id,
          user_id: row.user_id,
          total_amount: row.total_amount,
          full_name: row.full_name,
          phone: row.phone,
          address: row.address,
          city: row.city,
          state: row.state,
          pincode: row.pincode,
          payment_method: row.payment_method,
          payment_status: row.payment_status,
          order_status: row.order_status,

       
          razorpay_order_id: row.razorpay_order_id,
          razorpay_payment_id: row.razorpay_payment_id,

          created_at: row.created_at,
          items: [],
        });
      }

      if (row.item_id !== null) {
        orderMap.get(row.id).items.push({
          id: row.item_id,
          book_id: row.book_id,
          title: row.item_title,
          price: row.item_price,
          quantity: row.quantity,
        });
      }
    }

    const orders = Array.from(orderMap.values());

    
    return NextResponse.json(
      {
        message: "Orders fetched successfully",
        count: orders.length,
        orders,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("GET ORDERS ERROR:", error);

    return NextResponse.json(
      {
        message: "Unable to fetch orders",
        error: error.message,
        code: error.code,
        sqlMessage: error.sqlMessage,
      },
      { status: 500 }
    );
  }
}
