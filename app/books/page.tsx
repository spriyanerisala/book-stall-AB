
"use client";

import { useEffect, useState } from "react";
import BookCard, { type BookType } from "../../components/BookCard";

export default function BooksPage() {
  const [books, setBooks] = useState<BookType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");


  useEffect(() => {
    const fetchBooks = async () => {
      try {
        setLoading(true);
        setError("");

        const res = await fetch("/api/books");
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Failed to fetch books");
        }

        if (Array.isArray(data.books)) {

          setBooks(data.books);
        } else {
          setBooks([]);
        }
      } catch (err) {
        console.error("Fetch books error:", err);
        setError(
          err instanceof Error ? err.message : "Something went wrong"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchBooks();
  }, []);


  const handleAddToCart = async (bookId: string) => {
    try {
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

      if (!res.ok) {
        alert(data.message || "Unable to add book to cart");
        return;
      }

      alert(data.message || "Book added to cart successfully!");
    } catch (err) {
      console.error("Add to cart error:", err);
      alert("Unable to add book to cart");
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">

    
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-amber-800 font-semibold">
          Explore Our Collection
        </p>

        <h1 className="font-serif text-3xl sm:text-4xl font-bold text-stone-900 mt-2">
          Complete Book Shelf
        </h1>

        <p className="text-stone-600 mt-2">
          Discover all books available in our store.
        </p>
      </div>

     
      {!loading && !error && (
        <p className="text-sm text-stone-600 mb-6">
          Showing {books.length} books
        </p>
      )}

    
      {loading ? (
        <p className="text-center text-stone-500 py-16">
          Loading books...
        </p>
      ) : error ? (
        <div className="text-center py-16">
          <p className="text-red-600">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="mt-4 bg-stone-900 text-white px-5 py-2 rounded-md"
          >
            Try Again
          </button>
        </div>
      ) : books.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-lg p-12 text-center">
          <p className="text-stone-600">
            No books available at the moment.
          </p>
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
    </main>
  );
}
