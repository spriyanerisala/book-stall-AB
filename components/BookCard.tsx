
"use client";

import React from "react";

export interface BookType {
  id: string;
  title: string;
  author: string;
  description: string;
  price: number;
  category: string;
  image: string;
  stock: number;
  isbn?: string;
}

interface BookCardProps {
  book: BookType;
  isAdmin?: boolean;
  onAddToCart?: (bookId: string) => void;
  onEdit?: (book: BookType) => void;
  onDelete?: (bookId: string) => void;
}

export default function BookCard({
  book,
  isAdmin,
  onAddToCart,
  onEdit,
  onDelete,
}: BookCardProps) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md transition">
      <div>
        <div className="h-48 sm:h-52 lg:h-56 bg-gray-100 overflow-hidden">
          <img
            src={book.image || "https://placeholder.com"}
            alt={book.title}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="p-4">
          <span className="text-xs font-semibold text-indigo-600 uppercase tracking-wide">
            {book.category}
          </span>

          <h3 className="text-base sm:text-lg font-bold text-gray-900 mt-1 line-clamp-1">
            {book.title}
          </h3>

          <p className="text-xs text-gray-500 mb-2">
            by {book.author}
          </p>

          <p className="text-xs sm:text-sm text-gray-600 line-clamp-2">
            {book.description}
          </p>
        </div>
      </div>

      <div className="p-4 pt-0">
        <div className="flex justify-between items-center border-t pt-3 mb-3">
          <span className="text-lg font-bold text-gray-900">
            ₹{book.price}
          </span>

          <span
            className={`text-xs px-2 py-1 rounded font-medium ${
              book.stock > 0
                ? "bg-green-100 text-green-700"
                : "bg-red-100 text-red-700"
            }`}
          >
            {book.stock > 0 ? `Stock: ${book.stock}` : "Out of Stock"}
          </span>
        </div>

        {onAddToCart && (
          <button
            disabled={book.stock <= 0}
            onClick={() => onAddToCart(String(book.id))}
            className="w-full bg-gray-800 hover:bg-gray-900 cursor-pointer disabled:bg-gray-300 text-white text-sm font-medium py-2.5 sm:py-2 rounded-lg transition mb-2"
          >
            {book.stock > 0 ? "Add to Cart" : "Unavailable"}
          </button>
        )}

        {isAdmin && onEdit && onDelete && (
          <div className="flex gap-2">
            <button
              onClick={() => onEdit(book)}
              className="flex-1 bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold py-2 rounded-lg transition"
            >
              Edit
            </button>

            <button
              onClick={() => onDelete(String(book.id))}
              className="flex-1 bg-red-600 hover:bg-red-700 text-white text-xs font-semibold py-2 rounded-lg transition"
            >
              Delete
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
