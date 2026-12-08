
import { NextResponse } from "next/server";
import connectDB from "../../../../lib/db";
import { requireAdmin } from "../../../../lib/auth";
import cloudinary from "../../../../lib/cloudinary";

function validId(id) {
  return /^\d+$/.test(String(id)) && Number(id) > 0;
}


export async function GET(request, { params }) {
  try {
    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { message: "Invalid book ID" },
        { status: 400 }
      );
    }

    const db = await connectDB();

    const [rows] = await db.execute(
      "SELECT * FROM books WHERE id = ? AND isActive = TRUE",
      [Number(id)]
    );

    if (!rows.length) {
      return NextResponse.json(
        { message: "Book not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({ book: rows[0] });

  } catch (error) {
    console.error("Get Book Error:", error);

    return NextResponse.json(
      { message: "Unable to fetch book", error: error.message },
      { status: 500 }
    );
  }
}


 export async function PUT(request, { params }) {
  let uploadedPublicId = null;

  try {
    const { error } = await requireAdmin();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { message: "Invalid book ID" },
        { status: 400 }
      );
    }

    const db = await connectDB();

    const [existingRows] = await db.execute(
      "SELECT * FROM books WHERE id = ?",
      [Number(id)]
    );

    if (!existingRows.length) {
      return NextResponse.json(
        { message: "Book not found" },
        { status: 404 }
      );
    }

    const existingBook = existingRows[0];
    const formData = await request.formData();

    const fields = [
      "title",
      "author",
      "description",
      "category",
    ];

    const updates = {};

    for (const field of fields) {
      const value = formData.get(field);

      if (value !== null) {
        if (typeof value !== "string" || !value.trim()) {
          return NextResponse.json(
            { message: `Invalid ${field}` },
            { status: 400 }
          );
        }

        updates[field] = value.trim();
      }
    }

    const priceRaw = formData.get("price");

    if (priceRaw !== null) {
      if (typeof priceRaw !== "string" || !priceRaw.trim()) {
        return NextResponse.json(
          { message: "Invalid price" },
          { status: 400 }
        );
      }

      const price = Number(priceRaw);

      if (!Number.isFinite(price) || price < 0) {
        return NextResponse.json(
          { message: "Invalid price" },
          { status: 400 }
        );
      }

      updates.price = price;
    }

    const stockRaw = formData.get("stock");

    if (stockRaw !== null) {
      if (typeof stockRaw !== "string" || !stockRaw.trim()) {
        return NextResponse.json(
          { message: "Invalid stock" },
          { status: 400 }
        );
      }

      const stock = Number(stockRaw);

      if (!Number.isInteger(stock) || stock < 0) {
        return NextResponse.json(
          { message: "Invalid stock" },
          { status: 400 }
        );
      }

      updates.stock = stock;
    }

    const isbn = formData.get("isbn");

    if (isbn !== null) {
      if (typeof isbn !== "string") {
        return NextResponse.json(
          { message: "Invalid ISBN" },
          { status: 400 }
        );
      }

      updates.isbn = isbn.trim() || null;
    }

    const image = formData.get("image");

    if (image instanceof File && image.size > 0) {
      const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp",
      ];

      if (!allowedTypes.includes(image.type)) {
        return NextResponse.json(
          { message: "Invalid image format" },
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

      updates.image = uploadResult.secure_url;
      updates.imagePublicId = uploadResult.public_id;
    }

    const isActiveRaw = formData.get("isActive");

    if (isActiveRaw !== null) {
      if (
        typeof isActiveRaw !== "string" ||
        !["true", "false"].includes(isActiveRaw)
      ) {
        return NextResponse.json(
          { message: "Invalid active status" },
          { status: 400 }
        );
      }

      updates.isActive = isActiveRaw === "true";
    }

    const updateFields = Object.keys(updates);

    if (!updateFields.length) {
      return NextResponse.json(
        { message: "No changes provided" },
        { status: 400 }
      );
    }

    const setQuery = updateFields
      .map((field) => `\`${field}\` = ?`)
      .join(", ");

    const values = updateFields.map(
      (field) => updates[field]
    );

    values.push(Number(id));

    await db.execute(
      `UPDATE books SET ${setQuery} WHERE id = ?`,
      values
    );

    if (uploadedPublicId && existingBook.imagePublicId) {
      try {
        await cloudinary.uploader.destroy(
          existingBook.imagePublicId
        );
      } catch (cleanupError) {
        console.error("Old image cleanup error:", cleanupError);
      }
    }

    const [updatedRows] = await db.execute(
      "SELECT * FROM books WHERE id = ?",
      [Number(id)]
    );

    return NextResponse.json({
      message: "Book updated successfully",
      book: updatedRows[0],
    });

  } catch (error) {
    console.error("Update Book Error:", error);

    if (uploadedPublicId) {
      try {
        await cloudinary.uploader.destroy(uploadedPublicId);
      } catch (cleanupError) {
        console.error("New image cleanup error:", cleanupError);
      }
    }

    if (error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { message: "ISBN already exists" },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "Unable to update book", error: error.message },
      { status: 500 }
    );
  }
}


export async function DELETE(request, { params }) {
  try {
    const { error } = await requireAdmin();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 403 }
      );
    }

    const { id } = await params;

    if (!validId(id)) {
      return NextResponse.json(
        { message: "Invalid book ID" },
        { status: 400 }
      );
    }

    const db = await connectDB();

    const [rows] = await db.execute(
      "SELECT * FROM books WHERE id = ?",
      [Number(id)]
    );

    if (!rows.length) {
      return NextResponse.json(
        { message: "Book not found" },
        { status: 404 }
      );
    }

    await db.execute(
      "DELETE FROM books WHERE id = ?",
      [Number(id)]
    );

    if (rows[0].imagePublicId) {
      try {
        await cloudinary.uploader.destroy(
          rows[0].imagePublicId
        );
      } catch (cloudinaryError) {
        console.error("Cloudinary delete error:", cloudinaryError);
      }
    }

    return NextResponse.json({
      message: "Book deleted successfully",
    });

  } catch (error) {
    console.error("Delete Book Error:", error);

    return NextResponse.json(
      { message: "Unable to delete book", error: error.message },
      { status: 500 }
    );
  }
}
