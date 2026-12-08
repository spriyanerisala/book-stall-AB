
import { NextResponse } from "next/server";
import connectDB from "../../../lib/db";
import { requireAuth } from "../../../lib/auth";


function isValidId(value) {
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0;
}

function isValidQuantity(value) {
  return Number.isSafeInteger(value) && value > 0;
}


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

    const [items] = await db.execute(
      `SELECT
        c.id AS cartItemId,
        c.book_id AS bookId,
        c.quantity,
        b.title,
        b.author,
        b.description,
        b.price,
        b.category,
        b.image,
        b.stock,
        b.isbn,
        (b.price * c.quantity) AS subtotal
       FROM cart_items AS c
       INNER JOIN books AS b
         ON c.book_id = b.id
       WHERE c.user_id = ?
         AND b.isActive = 1
       ORDER BY c.created_at DESC`,
      [user.id]
    );

    const totalAmount = items.reduce(
      (total, item) => total + Number(item.subtotal),
      0
    );

    return NextResponse.json(
      {
        message: "Cart fetched successfully",
        items,
        totalAmount,
        totalItems: items.reduce(
          (total, item) => total + Number(item.quantity),
          0
        ),
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("GET CART ERROR:", error);

    return NextResponse.json(
      { message: "Unable to fetch cart" },
      { status: 500 }
    );
  }
}


export async function POST(request) {
  try {
    const { user, error } = await requireAuth();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 401 }
      );
    }

    const body = await request.json();

    const bookId = Number(body.bookId);
    const quantity = body.quantity === undefined
      ? 1
      : Number(body.quantity);

    if (!isValidId(bookId) || !isValidQuantity(quantity)) {
      return NextResponse.json(
        { message: "Invalid book ID or quantity" },
        { status: 400 }
      );
    }

    const db = await connectDB();

    // Check whether book exists and is active
    const [books] = await db.execute(
      `SELECT id, title, stock
       FROM books
       WHERE id = ? AND isActive = 1`,
      [bookId]
    );

    if (books.length === 0) {
      return NextResponse.json(
        { message: "Book not found or inactive" },
        { status: 404 }
      );
    }

    const book = books[0];

   
    const [existingItems] = await db.execute(
      `SELECT quantity
       FROM cart_items
       WHERE user_id = ? AND book_id = ?`,
      [user.id, bookId]
    );

    const currentQuantity = existingItems.length
      ? Number(existingItems[0].quantity)
      : 0;

    const newQuantity = currentQuantity + quantity;

    // Check available stock
    if (newQuantity > Number(book.stock)) {
      return NextResponse.json(
        {
          message: `Only ${book.stock} copies available`,
        },
        { status: 400 }
      );
    }

    // Insert or update cart
    await db.execute(
      `INSERT INTO cart_items
        (user_id, book_id, quantity)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
        quantity = quantity + VALUES(quantity)`,
      [user.id, bookId, quantity]
    );

    return NextResponse.json(
      {
        message: "Book added to cart successfully",
        bookId,
        quantity: newQuantity,
      },
      { status: 200 }
    );

  } catch (error) {
    console.error("POST CART ERROR:", error);

    return NextResponse.json(
      {
        message: "Unable to add book to cart",
        error: error.message,
        code: error.code,
      },
      { status: 500 }
    );
  }
}



export async function PUT(request) {
  try {
    const { user, error } = await requireAuth();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 401 }
      );
    }

    const body = await request.json();

    const bookId = Number(body.bookId);
    const quantity = Number(body.quantity);

    if (!isValidId(bookId) || !isValidQuantity(quantity)) {
      return NextResponse.json(
        { message: "Invalid book ID or quantity" },
        { status: 400 }
      );
    }

    const db = await connectDB();

    // Check book stock
    const [books] = await db.execute(
      `SELECT stock
       FROM books
       WHERE id = ? AND isActive = 1`,
      [bookId]
    );

    if (books.length === 0) {
      return NextResponse.json(
        { message: "Book not found or inactive" },
        { status: 404 }
      );
    }

    if (quantity > Number(books[0].stock)) {
      return NextResponse.json(
        {
          message: `Only ${books[0].stock} copies available`,
        },
        { status: 400 }
      );
    }

    // Update cart quantity
    const [result] = await db.execute(
      `UPDATE cart_items
       SET quantity = ?
       WHERE user_id = ? AND book_id = ?`,
      [quantity, user.id, bookId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Book not found in cart" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Cart updated successfully" },
      { status: 200 }
    );

  } catch (error) {
    console.error("PUT CART ERROR:", error);

    return NextResponse.json(
      { message: "Unable to update cart" },
      { status: 500 }
    );
  }
}



export async function DELETE(request) {
  try {
    const { user, error } = await requireAuth();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 401 }
      );
    }

    const body = await request.json();
    const bookId = Number(body.bookId);

    if (!isValidId(bookId)) {
      return NextResponse.json(
        { message: "Invalid book ID" },
        { status: 400 }
      );
    }

    const db = await connectDB();

    const [result] = await db.execute(
      `DELETE FROM cart_items
       WHERE user_id = ? AND book_id = ?`,
      [user.id, bookId]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json(
        { message: "Book not found in cart" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "Book removed from cart successfully" },
      { status: 200 }
    );

  } catch (error) {
    console.error("DELETE CART ERROR:", error);

    return NextResponse.json(
      { message: "Unable to remove book from cart" },
      { status: 500 }
    );
  }
}
