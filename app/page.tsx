
"use client";

import React, { useState, useEffect, FormEvent } from "react";
import BookCard, { BookType } from "../components/BookCard";
import Home from '../components/Home';
export default function BooksPage() {
  const [books, setBooks] = useState<BookType[]>([]);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);

  // Modal States
  const [showModal, setShowModal] = useState(false);
  const [editingBook, setEditingBook] = useState<BookType | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form States
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [category, setCategory] = useState("");
  const [stock, setStock] = useState("");
  const [isbn, setIsbn] = useState("");
  const [imageFile, setImageFile] = useState<File | null>(null);

  // Check Admin
  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        const u = data?.user || data;
        if (u?.role === "admin") setIsAdmin(true);
      })
      .catch(() => {});
  }, []);

  // Fetch Books
  const fetchBooks = async () => {
    try {
      setLoading(true);

      const params = new URLSearchParams();

      if (search.trim()) {
        params.append("search", search.trim());
      }

      if (categoryFilter.trim()) {
        params.append("category", categoryFilter.trim());
      }

      const res = await fetch(`/api/books?${params.toString()}`);
      const data = await res.json();

      if (res.ok) {
        setBooks(data.books || []);
      }
    } catch (error) {
      console.error("Fetch books error:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(fetchBooks, 300);
    return () => clearTimeout(timer);
  }, [search, categoryFilter]);

  // Add To Cart
  const handleAddToCart = async (bookId: string) => {
    try {
      const res = await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bookId, quantity: 1 }),
      });

      const data = await res.json();

      alert(
        data.message ||
          (res.ok ? "Added to bag!" : "Please sign in first")
      );
    } catch {
      alert("Something went wrong!");
    }
  };

  // Open Add Modal
  const openAddModal = () => {
    setEditingBook(null);
    setTitle("");
    setAuthor("");
    setDescription("");
    setPrice("");
    setCategory("");
    setStock("");
    setIsbn("");
    setImageFile(null);
    setShowModal(true);
  };

  // Open Edit Modal
  const openEditModal = (book: BookType) => {
    setEditingBook(book);
    setTitle(book.title);
    setAuthor(book.author);
    setDescription(book.description);
    setPrice(String(book.price));
    setCategory(book.category);
    setStock(String(book.stock));
    setIsbn(book.isbn || "");
    setImageFile(null);
    setShowModal(true);
  };

  // Add / Update Book
  const handleFormSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const formData = new FormData();

      formData.append("title", title);
      formData.append("author", author);
      formData.append("description", description);
      formData.append("price", price);
      formData.append("category", category);
      formData.append("stock", stock);

      if (isbn.trim()) {
        formData.append("isbn", isbn.trim());
      }

      if (imageFile) {
        formData.append("image", imageFile);
      }

      const url = editingBook
        ? `/api/books/${editingBook._id}`
        : "/api/books";

      const method = editingBook ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        alert(data.message || "Operation failed");
        return;
      }

      alert(data.message || "Book saved successfully!");

      setShowModal(false);
      await fetchBooks();
    } catch (error) {
      console.error("Save book error:", error);
      alert("Something went wrong!");
    } finally {
      setSubmitting(false);
    }
  };

  // Delete Book
  const handleDelete = async (id: string) => {
    if (!confirm("Permanently remove this book from the catalog?")) {
      return;
    }

    try {
      const res = await fetch(`/api/books/${id}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok) {
        alert(data.message);
        setBooks((prev) => prev.filter((b) => b._id !== id));
      } else {
        alert(data.message || "Failed to delete");
      }
    } catch {
      alert("Something went wrong!");
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <Home/>
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4 pb-6 border-b border-stone-200 mb-8">

        <div>
          <p className="text-xs uppercase tracking-widest text-amber-800 font-semibold">
            Library Collection
          </p>

          <h1 className="font-serif-editorial text-2xl sm:text-4xl font-bold text-stone-900 mt-1">
            All Books
          </h1>
        </div>

        {isAdmin && (
          <button
            onClick={openAddModal}
            className="w-full sm:w-auto bg-stone-900 hover:bg-amber-800 text-[#FAF8F5] text-xs font-semibold uppercase tracking-wider px-5 py-3 rounded-md transition"
          >
            + Add New Title
          </button>
        )}
      </div>

      {/* Search & Category Filter */}
      <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-8">

        <input
          type="text"
          placeholder="Search by book title or author name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 px-4 py-2.5 bg-white border border-stone-300 rounded-md text-sm focus:border-stone-900 outline-none"
        />

        <input
          type="text"
          placeholder="Category (e.g. Programming)"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="w-full sm:w-64 lg:w-72 px-4 py-2.5 bg-white border border-stone-300 rounded-md text-sm focus:border-stone-900 outline-none"
        />
      </div>

      {/* Books Grid */}
      {loading ? (
        <p className="text-center text-stone-500 py-16 text-sm">
          Loading catalog...
        </p>
      ) : books.length === 0 ? (
        <div className="bg-white border border-stone-200 rounded-lg p-12 text-center text-stone-500 text-sm">
          No books matched your search criteria.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">

          {books.map((book) => (
            <BookCard
              key={book._id}
              book={book}
              isAdmin={isAdmin}
              onAddToCart={handleAddToCart}
              onEdit={openEditModal}
              onDelete={handleDelete}
            />
          ))}

        </div>
      )}

      {/* Admin Add/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-stone-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50">

          <div className="bg-[#FAF8F5] border border-stone-200 rounded-xl w-full max-w-lg p-5 sm:p-6 max-h-[90vh] overflow-y-auto shadow-2xl">

            {/* Modal Header */}
            <div className="flex justify-between items-center pb-3 mb-4 border-b border-stone-200">

              <h2 className="font-serif-editorial text-xl font-bold text-stone-900">
                {editingBook ? "Edit Book Details" : "Add New Book"}
              </h2>

              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="text-stone-500 hover:text-stone-900 text-2xl leading-none"
              >
                ×
              </button>

            </div>

            {/* Book Form */}
            <form onSubmit={handleFormSubmit} className="space-y-3.5">

              {/* Title */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Title *
                </label>

                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              {/* Author & Category */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Author *
                  </label>

                  <input
                    type="text"
                    required
                    value={author}
                    onChange={(e) => setAuthor(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Category *
                  </label>

                  <input
                    type="text"
                    required
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

              </div>

              {/* Description */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Description *
                </label>

                <textarea
                  rows={3}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              {/* Price & Stock */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Price (₹) *
                  </label>

                  <input
                    type="number"
                    min="0"
                    required
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Stock *
                  </label>

                  <input
                    type="number"
                    min="0"
                    required
                    value={stock}
                    onChange={(e) => setStock(e.target.value)}
                    className="w-full bg-white border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />
                </div>

              </div>

              {/* ISBN */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  ISBN (Optional)
                </label>

                <input
                  type="text"
                  value={isbn}
                  onChange={(e) => setIsbn(e.target.value)}
                  className="w-full bg-white border border-stone-300 rounded-md px-3 py-2 text-sm"
                />
              </div>

              {/* Cover Image */}
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">
                  Cover Image {editingBook ? "(Leave empty to keep current)" : "*"}
                </label>

                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  required={!editingBook}
                  onChange={(e) =>
                    setImageFile(e.target.files?.[0] || null)
                  }
                  className="w-full bg-white border border-stone-300 rounded-md px-3 py-1.5 text-sm"
                />

                <p className="text-xs text-stone-500 mt-1">
                  Supported formats: JPG, PNG, WEBP
                </p>
              </div>

              {/* Form Buttons */}
              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 pt-4">

                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  disabled={submitting}
                  className="px-4 py-2 border border-stone-300 rounded-md text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 bg-stone-900 hover:bg-amber-800 text-white rounded-md text-xs font-semibold uppercase tracking-wider transition disabled:opacity-50"
                >
                  {submitting
                    ? "Saving..."
                    : editingBook
                    ? "Update Book"
                    : "Save Book"}
                </button>

              </div>

            </form>

          </div>
        </div>
      )}

    </div>
  );
}
