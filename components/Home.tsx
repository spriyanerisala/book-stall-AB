
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import BookCard, { BookType } from "../components/BookCard";

export default function HomePage() {
  const [books, setBooks] = useState<BookType[]>([]);
  const [loading, setLoading] = useState<boolean>(true);



  useEffect(() => {
    const fetchBooks = async () => {
      try {
        setLoading(true);

        const res = await fetch("/api/books");
        const data = await res.json();

        console.log("Books API response:", data);

        if (!res.ok) {
          throw new Error(data.message || "Failed to fetch books");
        }

        if (data.books && Array.isArray(data.books)) {
          setBooks(data.books.slice(0, 4));
        } else {
          setBooks([]);
        }
      } catch (error) {
        console.error("Fetch books error:", error);
        setBooks([]);
      } finally {
        setLoading(false);
      }
    };

    fetchBooks();
  }, []);

 

  const handleAddToCart = async (bookId: string) => {
    try {
      console.log("Book ID:", bookId);

      if (!bookId || !Number.isInteger(Number(bookId)) || Number(bookId) <= 0) {
        alert("Invalid book ID");
        return;
      }

      const res = await fetch("/api/cart", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          bookId,
          quantity: 1,
        }),
      });

      const data = await res.json();

      console.log("Cart API status:", res.status);
      console.log("Cart API response:", data);

      if (!res.ok) {
        alert(data.message || "Unable to add book to cart");
        return;
      }

      alert(data.message || "Book added to cart successfully!");
    } catch (error) {
      console.error("Add to cart error:", error);
      alert("Unable to add book to cart");
    }
  };



  return (
    <div>
      

      <section className="border-b border-stone-200 bg-[#F4EFE8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">

            <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
              <span className="inline-block text-xs font-semibold uppercase tracking-[0.2em] text-amber-800 border-b border-amber-800/40 pb-1">
                Curated Collection
              </span>

              <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-bold text-stone-900 leading-[1.15]">
                Books that shape how you think & build.
              </h1>

              <p className="text-stone-600 text-sm sm:text-base lg:text-lg max-w-xl mx-auto lg:mx-0 leading-relaxed">
                A thoughtfully curated collection of computer science
                classics, software engineering guides, and timeless
                literature.
              </p>

              <div className="flex flex-col sm:flex-row justify-center lg:justify-start gap-3 pt-2">
                <Link
                  href="/books"
                  className="bg-stone-900 hover:bg-amber-800 text-[#FAF8F5] text-xs font-semibold uppercase tracking-wider px-7 py-3.5 rounded-md transition-colors"
                >
                  Explore Catalog
                </Link>

                <Link
                  href="/orders"
                  className="border border-stone-400 hover:border-stone-900 text-stone-800 text-xs font-semibold uppercase tracking-wider px-7 py-3.5 rounded-md transition-colors"
                >
                  Track Orders
                </Link>
              </div>
            </div>

           

            <div className="lg:col-span-5">
              <div className="bg-white border border-stone-200 rounded-xl p-6 sm:p-8 shadow-sm">
                <p className="text-xs uppercase tracking-widest text-stone-400 mb-3">
                  Reader&apos;s Note
                </p>

                <blockquote className="font-serif italic text-lg sm:text-xl text-stone-800 leading-relaxed mb-4">
                  “A room without books is like a body without a soul. Every
                  great developer starts with a well-worn shelf.”
                </blockquote>

                <div className="flex items-center justify-between pt-4 border-t border-stone-100 text-xs text-stone-500">
                  <span>Free Standard Shipping</span>

                  <span className="text-amber-800 font-semibold">
                    Verified Editions
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

    

      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">

       

        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-2">
          <div>
            <p className="text-xs uppercase tracking-widest text-amber-800 font-semibold">
              Fresh on the Shelf
            </p>

            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mt-1">
              Latest Additions
            </h2>
          </div>

          <Link
            href="/books"
            className="text-xs font-semibold uppercase tracking-wider text-stone-700 hover:text-amber-800 transition"
          >
            View Complete Shelf →
          </Link>
        </div>

       

        {loading ? (
          <p className="text-center text-stone-500 py-12 text-sm">
            Loading books...
          </p>
        ) : books.length === 0 ? (
          <div className="bg-white border border-stone-200 rounded-lg p-12 text-center text-stone-500 text-sm">
            No books on the shelf yet. Sign in as Admin to add your first
            book.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {books.map((book) => (
              <BookCard
                key={book.id}
                book={book}
                onAddToCart={handleAddToCart}
              />
            ))}
          </div>
        )}

      </section>
    </div>
  );
}
