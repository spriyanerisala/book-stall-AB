
import { NextResponse } from "next/server";
import cloudinary from "../../../lib/cloudinary";
import { requireAdmin } from "../../../lib/auth";

export const runtime = "nodejs";

export async function POST(request) {
  try {
    const { user, error } = await requireAdmin();

    if (error) {
      return NextResponse.json(
        { message: error },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("image");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { message: "Please select an image" },
        { status: 400 }
      );
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { message: "Only JPG, PNG and WEBP images allowed" },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const uploadResult = await new Promise(
      (resolve, reject) => {
        cloudinary.uploader.upload_stream(
          {
            folder: "book-store/books",
            resource_type: "image",
          },
          (error, result) => {
            if (error) {
              reject(error);
            } else {
              resolve(result);
            }
          }
        ).end(buffer);
      }
    );

    return NextResponse.json(
      {
        message: "Image uploaded successfully",
        image: uploadResult.secure_url,
        imagePublicId: uploadResult.public_id,
      },
      { status: 201 }
    );

  } catch (err) {
    console.error("Cloudinary Upload Error:", err);

    return NextResponse.json(
      { message: "Image upload failed" },
      { status: 500 }
    );
  }
}
