
import { NextResponse } from "next/server";
import connectDB from "../../../lib/db";
import { requireAdmin } from "../../../lib/auth";
import cloudinary from "../../../lib/cloudinary";


export async function GET(request) {
  try {
    const db = await connectDB();

    const { searchParams } = new URL(request.url);

    const search = searchParams.get("search") || "";
    const category = searchParams.get("category") || "";

    let sql = `
      SELECT *
      FROM books
      WHERE isActive = TRUE
    `;

    const values = [];

    if (search.trim()) {
      sql += ` AND (title LIKE ? OR author LIKE ?)`;
      values.push(`%${search}%`, `%${search}%`);
    }

    if (category.trim()) {
      sql += ` AND category = ?`;
      values.push(category);
    }

    sql += ` ORDER BY createdAt DESC`;

    const [books] = await db.execute(sql, values);

    return NextResponse.json({
      count: books.length,
      books,
    });

  } catch (error) {
    console.error("Fetch Books Error:", error);

    return NextResponse.json(
      { message: "Unable to fetch books", error: error.message },
      { status: 500 }
    );
  }
}


export async function POST(request) {
  let uploadedPublicId = null;

  try {
    const { error } = await requireAdmin();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 403 }
      );
    }

    const formData = await request.formData();

    const title = formData.get("title");
    const author = formData.get("author");
    const description = formData.get("description");
    const priceRaw = formData.get("price");
    const category = formData.get("category");
    const stockRaw = formData.get("stock");
    const isbn = formData.get("isbn");
    const image = formData.get("image");

    if (
      typeof title !== "string" || !title.trim() ||
      typeof author !== "string" || !author.trim() ||
      typeof description !== "string" || !description.trim() ||
      typeof category !== "string" || !category.trim() ||
      typeof priceRaw !== "string" ||
      typeof stockRaw !== "string"
    ) {
      return NextResponse.json(
        { message: "Please provide all required fields" },
        { status: 400 }
      );
    }

    const price = Number(priceRaw);
    const stock = Number(stockRaw);

    if (
      !Number.isFinite(price) ||
      price < 0 ||
      !Number.isInteger(stock) ||
      stock < 0
    ) {
      return NextResponse.json(
        { message: "Invalid price or stock" },
        { status: 400 }
      );
    }

    if (!(image instanceof File) || image.size === 0) {
      return NextResponse.json(
        { message: "Please select a book image" },
        { status: 400 }
      );
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(image.type)) {
      return NextResponse.json(
        { message: "Only JPG, PNG and WEBP images allowed" },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await image.arrayBuffer());

    const uploadResult = await new Promise((resolve, reject) => {
      cloudinary.uploader.upload_stream(
        {
          folder: "book-store/books",
          resource_type: "image",
        },
        (err, result) => {
          if (err) reject(err);
          else resolve(result);
        }
      ).end(buffer);
    });

    uploadedPublicId = uploadResult.public_id;

    const db = await connectDB();

    const [result] = await db.execute(
      `INSERT INTO books
       (title, author, description, price, category,
        image, imagePublicId, stock, isbn, isActive)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, TRUE)`,
      [
        title.trim(),
        author.trim(),
        description.trim(),
        price,
        category.trim(),
        uploadResult.secure_url,
        uploadResult.public_id,
        stock,
        typeof isbn === "string" && isbn.trim()
          ? isbn.trim()
          : null,
      ]
    );

    const [rows] = await db.execute(
      "SELECT * FROM books WHERE id = ?",
      [result.insertId]
    );

    return NextResponse.json(
      {
        message: "Book added successfully",
        book: rows[0],
      },
      { status: 201 }
    );

  } catch (error) {
    console.error("Add Book Error:", error);

    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId);
      } catch (cleanupError) {
        console.error("Cloudinary cleanup Error:", cleanupError);
      }
    }

    if (error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { message: "ISBN already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Unable to add book", error: error.message },
      { status: 500 }
    );
  }
}
