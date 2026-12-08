
import { NextResponse } from "next/server";
import connectDB from "../../../../lib/db";
import { requireAdmin } from "../../../../lib/auth";

export async function POST(request) {
  try {
    const db = await connectDB();

    // Verify admin
    const { error } = await requireAdmin();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 403 }
      );
    }

    const {
      title,
      author,
      description,
      price,
      category,
      image,
      imagePublicId,
      stock,
      isbn,
    } = await request.json();

   
    if (
      !title?.trim() ||
      !author?.trim() ||
      !description?.trim() ||
      price === undefined ||
      price === null ||
      !category?.trim() ||
      stock === undefined ||
      stock === null
    ) {
      return NextResponse.json(
        { message: "Please fill all required fields" },
        { status: 400 }
      );
    }

    if (
      !Number.isFinite(Number(price)) ||
      Number(price) < 0 ||
      !Number.isInteger(Number(stock)) ||
      Number(stock) < 0
    ) {
      return NextResponse.json(
        { message: "Invalid price or stock value" },
        { status: 400 }
      );
    }

    // Insert book into MySQL
    const [result] = await db.execute(
      `INSERT INTO books
      (title, author, description, price, category, image, imagePublicId, stock, isbn)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        title.trim(),
        author.trim(),
        description.trim(),
        Number(price),
        category.trim(),
        image || "",
        imagePublicId || "",
        Number(stock),
        isbn?.trim() || null,
      ]
    );

    return NextResponse.json(
      {
        success: true,
        message: "Book added successfully",
        bookId: result.insertId,
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("ADD BOOK ERROR:", error);

    if (error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { message: "ISBN already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Unable to add book" },
      { status: 500 }
    );
  }
}
