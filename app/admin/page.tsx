/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { useRouter } from "next/navigation";

type Tab = "dashboard" | "books" | "users" | "orders" | "payments";

type User = {
  id: number;
  name: string;
  email: string;
  role: string;
  created_at: string;
};

type Book = {
  id: number;
  title: string;
  author: string;
  description: string;
  price: number | string;
  category: string;
  image: string;
  stock: number;
  isbn: string | null;
  isActive: boolean | number | string;
};

type OrderItem = {
  id: number;
  book_id: number;
  title: string;
  price: number | string;
  quantity: number;
};

type Order = {
  id: number;
  user_id: number;
  total_amount: number | string;
  full_name: string;
  phone: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  payment_method: string;
  payment_status: string;
  order_status: string;
  razorpay_order_id?: string | null;
  razorpay_payment_id?: string | null;
  created_at: string;
  items: OrderItem[];
};

const initialForm = {
  title: "",
  author: "",
  description: "",
  price: "",
  category: "",
  stock: "",
  isbn: "",
  isActive: true,
};

export default function AdminPage() {
  const router = useRouter();

  const [tab, setTab] = useState<Tab>("dashboard");

  const [books, setBooks] = useState<Book[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);

  const [loading, setLoading] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [message, setMessage] = useState("");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  const [form, setForm] = useState(initialForm);
  const [image, setImage] = useState<File | null>(null);

  
  const handleLogout = async () => {
    try {
      setLoggingOut(true);
      setMessage("");

      const res = await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Logout failed");
      }

   
      router.replace("/login");
      router.refresh();

    } catch (error) {
      console.error("Logout Error:", error);

      setMessage(
        error instanceof Error
          ? error.message
          : "Unable to logout"
      );

      setLoggingOut(false);
    }
  };

 

  const fetchBooks = useCallback(async () => {
    const res = await fetch("/api/books?admin=true", {
      credentials: "include",
      cache: "no-store",
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Unable to fetch books");
    }

    setBooks(data.books || []);
  }, []);

  
  const fetchUsers = useCallback(async () => {
    const res = await fetch("/api/admin/users", {
      credentials: "include",
      cache: "no-store",
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Unable to fetch users");
    }

    setUsers(data.users || []);
  }, []);

  

  const fetchOrders = useCallback(async () => {
    const res = await fetch("/api/orders", {
      credentials: "include",
      cache: "no-store",
    });

    const data = await res.json();

    if (!res.ok) {
      throw new Error(data.message || "Unable to fetch orders");
    }

    setOrders(data.orders || []);
  }, []);


  const fetchAllData = useCallback(async () => {
    try {
      setLoading(true);
      setMessage("");

      const results = await Promise.allSettled([
        fetchBooks(),
        fetchUsers(),
        fetchOrders(),
      ]);

      const failed = results.some(
        (result) => result.status === "rejected"
      );

      if (failed) {
        const errors = results
          .filter(
            (result): result is PromiseRejectedResult =>
              result.status === "rejected"
          )
          .map((result) => String(result.reason));

        console.error("Admin data errors:", errors);

        setMessage(
          "Some dashboard data could not be loaded. Please refresh."
        );
      }
    } catch (error) {
      console.error("Admin dashboard error:", error);
      setMessage("Unable to load dashboard data");
    } finally {
      setLoading(false);
    }
  }, [fetchBooks, fetchUsers, fetchOrders]);

  useEffect(() => {
    fetchAllData();
  }, [fetchAllData]);



  const formatDate = (date: string) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  const formatCurrency = (amount: number | string) => {
    return `₹${Number(amount || 0).toLocaleString("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  };



  const totalBooks = books.length;
  const totalUsers = users.length;
  const totalOrders = orders.length;

  const paidOrders = orders.filter(
    (order) => order.payment_status?.toLowerCase() === "paid"
  );

  const totalRevenue = paidOrders.reduce(
    (total, order) => total + Number(order.total_amount || 0),
    0
  );

  const pendingOrders = orders.filter(
    (order) => order.order_status?.toLowerCase() === "pending"
  ).length;


  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;

    setForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setImage(null);
    setMessage("");
    setShowForm(true);
  };

  const openEditForm = (book: Book) => {
    setEditingId(book.id);

    setForm({
      title: book.title,
      author: book.author,
      description: book.description,
      price: String(book.price),
      category: book.category,
      stock: String(book.stock),
      isbn: book.isbn || "",
      isActive: Boolean(book.isActive),
    });

    setImage(null);
    setMessage("");
    setShowForm(true);
  };



  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    try {
      setLoading(true);
      setMessage("");

      const formData = new FormData();

      formData.append("title", form.title);
      formData.append("author", form.author);
      formData.append("description", form.description);
      formData.append("price", form.price);
      formData.append("category", form.category);
      formData.append("stock", form.stock);
      formData.append("isbn", form.isbn);
      formData.append("isActive", String(form.isActive));

      if (image) {
        formData.append("image", image);
      }

      if (!editingId && !image) {
        throw new Error("Please select a book image");
      }

      const url = editingId
        ? `/api/books/${editingId}`
        : "/api/books";

      const res = await fetch(url, {
        method: editingId ? "PUT" : "POST",
        credentials: "include",
        body: formData,
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Book operation failed");
      }

      setMessage(data.message || "Book saved successfully");

      setShowForm(false);
      setEditingId(null);
      setForm(initialForm);
      setImage(null);

      await fetchBooks();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Something went wrong"
      );
    } finally {
      setLoading(false);
    }
  };



  const handleDelete = async (id: number) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this book?"
    );

    if (!confirmed) return;

    try {
      setLoading(true);
      setMessage("");

      const res = await fetch(`/api/books/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Delete failed");
      }

      setMessage(data.message || "Book deleted successfully");

      await fetchBooks();
    } catch (error) {
      setMessage(
        error instanceof Error ? error.message : "Delete failed"
      );
    } finally {
      setLoading(false);
    }
  };


  const statusBadge = (status: string) => {
    const value = (status || "unknown").toLowerCase();

    let style = "bg-gray-100 text-gray-700";

    if (
      ["paid", "delivered", "confirmed", "active", "admin"].includes(value)
    ) {
      style = "bg-green-100 text-green-700";
    } else if (
      ["pending", "shipped"].includes(value)
    ) {
      style = "bg-yellow-100 text-yellow-700";
    } else if (
      ["failed", "cancelled", "inactive"].includes(value)
    ) {
      style = "bg-red-100 text-red-700";
    }

    return (
      <span
        className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${style}`}
      >
        {status || "Unknown"}
      </span>
    );
  };

  

  const tabs: { id: Tab; label: string }[] = [
    { id: "dashboard", label: "Dashboard" },
    { id: "books", label: "Books" },
    { id: "users", label: "Users" },
    { id: "orders", label: "Orders" },
    { id: "payments", label: "Payments" },
  ];

  return (
    <main className="min-h-screen bg-[#f7f5f1] p-4 md:p-8">
      <div className="mx-auto max-w-7xl">

        

        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-800">
              BookStall Administration
            </p>

            <h1 className="mt-2 font-serif text-3xl font-bold text-stone-900 md:text-4xl">
              Admin Dashboard
            </h1>

            <p className="mt-2 text-sm text-stone-500">
              Manage your bookstore, customers, orders and payments.
            </p>
          </div>

          
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={fetchAllData}
              disabled={loading || loggingOut}
              className="rounded-lg bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-50"
            >
              {loading ? "Refreshing..." : "↻ Refresh"}
            </button>

            <button
              onClick={handleLogout}
              disabled={loggingOut}
              className="rounded-lg bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loggingOut ? "Logging out..." : "Logout"}
            </button>
          </div>
        </div>

        

        <div className="mb-7 flex flex-wrap gap-2">
          {tabs.map((item) => (
            <button
              key={item.id}
              onClick={() => {
                setTab(item.id);
                setMessage("");
              }}
              className={`rounded-lg px-5 py-3 text-sm font-semibold transition ${
                tab === item.id
                  ? "bg-stone-900 text-white"
                  : "border border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

       

        {message && (
          <div className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800">
            {message}
          </div>
        )}

        

        {tab === "dashboard" && (
          <section>
            <h2 className="mb-5 font-serif text-2xl font-bold text-stone-900">
              Overview
            </h2>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-stone-500">Total Books</p>
                <h3 className="mt-3 text-3xl font-bold text-stone-900">
                  {totalBooks}
                </h3>
                <p className="mt-2 text-xs text-stone-400">
                  Books in catalog
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-stone-500">Registered Users</p>
                <h3 className="mt-3 text-3xl font-bold text-stone-900">
                  {totalUsers}
                </h3>
                <p className="mt-2 text-xs text-stone-400">
                  Customer accounts
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-stone-500">Total Orders</p>
                <h3 className="mt-3 text-3xl font-bold text-stone-900">
                  {totalOrders}
                </h3>
                <p className="mt-2 text-xs text-stone-400">
                  {pendingOrders} pending orders
                </p>
              </div>

              <div className="rounded-xl border border-stone-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-stone-500">Paid Revenue</p>
                <h3 className="mt-3 text-3xl font-bold text-green-700">
                  {formatCurrency(totalRevenue)}
                </h3>
                <p className="mt-2 text-xs text-stone-400">
                  From paid orders only
                </p>
              </div>
            </div>

    

            <div className="mt-8 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="font-serif text-xl font-bold text-stone-900">
                  Recent Orders
                </h2>

                <button
                  onClick={() => setTab("orders")}
                  className="text-sm font-semibold text-amber-800 hover:underline"
                >
                  View All
                </button>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left">
                  <thead className="bg-stone-100 text-xs uppercase text-stone-500">
                    <tr>
                      <th className="p-3">Order ID</th>
                      <th className="p-3">Customer</th>
                      <th className="p-3">Amount</th>
                      <th className="p-3">Payment</th>
                      <th className="p-3">Date</th>
                    </tr>
                  </thead>

                  <tbody>
                    {orders.slice(0, 5).map((order) => (
                      <tr key={order.id} className="border-b border-stone-100">
                        <td className="p-3">#{order.id}</td>
                        <td className="p-3">{order.full_name || "-"}</td>
                        <td className="p-3">
                          {formatCurrency(order.total_amount)}
                        </td>
                        <td className="p-3">
                          {statusBadge(order.payment_status)}
                        </td>
                        <td className="p-3">
                          {formatDate(order.created_at)}
                        </td>
                      </tr>
                    ))}

                    {orders.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-8 text-center text-stone-500">
                          No orders found.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ================= BOOKS ================= */}

        {tab === "books" && (
          <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-serif text-2xl font-bold text-stone-900">
                  Books Management
                </h2>
                <p className="mt-1 text-sm text-stone-500">
                  Add, edit and delete books.
                </p>
              </div>

              <button
                onClick={openAddForm}
                className="rounded-lg bg-stone-900 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-800"
              >
                + Add Book
              </button>
            </div>

            {/* ADD / EDIT FORM */}

            {showForm && (
              <form
                onSubmit={handleSubmit}
                className="mb-8 grid gap-4 rounded-lg border border-stone-200 bg-stone-50 p-5 md:grid-cols-2"
              >
                <h3 className="text-lg font-bold md:col-span-2">
                  {editingId ? "Edit Book" : "Add New Book"}
                </h3>

                <input
                  name="title"
                  placeholder="Book Title"
                  value={form.title}
                  onChange={handleChange}
                  required
                  className="rounded border p-3"
                />

                <input
                  name="author"
                  placeholder="Author"
                  value={form.author}
                  onChange={handleChange}
                  required
                  className="rounded border p-3"
                />

                <input
                  name="category"
                  placeholder="Category"
                  value={form.category}
                  onChange={handleChange}
                  required
                  className="rounded border p-3"
                />

                <input
                  name="price"
                  type="number"
                  min="0"
                  step="0.01"
                  placeholder="Price"
                  value={form.price}
                  onChange={handleChange}
                  required
                  className="rounded border p-3"
                />

                <input
                  name="stock"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="Stock"
                  value={form.stock}
                  onChange={handleChange}
                  required
                  className="rounded border p-3"
                />

                <input
                  name="isbn"
                  placeholder="ISBN (Optional)"
                  value={form.isbn}
                  onChange={handleChange}
                  className="rounded border p-3"
                />

                <textarea
                  name="description"
                  placeholder="Book Description"
                  value={form.description}
                  onChange={handleChange}
                  required
                  rows={4}
                  className="rounded border p-3 md:col-span-2"
                />

                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-medium">
                    Book Image {editingId ? "(Optional)" : ""}
                  </label>

                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) =>
                      setImage(e.target.files?.[0] || null)
                    }
                    required={!editingId}
                    className="w-full rounded border p-3"
                  />
                </div>

                {editingId && (
                  <label className="flex items-center gap-2 md:col-span-2">
                    <input
                      type="checkbox"
                      checked={form.isActive}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          isActive: e.target.checked,
                        }))
                      }
                    />
                    Active
                  </label>
                )}

                <div className="flex gap-3 md:col-span-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="rounded-lg bg-green-700 px-6 py-3 text-white disabled:opacity-50"
                  >
                    {loading
                      ? "Saving..."
                      : editingId
                        ? "Update Book"
                        : "Add Book"}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setShowForm(false);
                      setEditingId(null);
                      setForm(initialForm);
                      setImage(null);
                    }}
                    className="rounded-lg bg-stone-200 px-6 py-3"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {/* BOOKS TABLE */}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-stone-100 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="p-3">Image</th>
                    <th className="p-3">ID</th>
                    <th className="p-3">Title</th>
                    <th className="p-3">Author</th>
                    <th className="p-3">Price</th>
                    <th className="p-3">Stock</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {books.map((book) => (
                    <tr key={book.id} className="border-b border-stone-100">
                      <td className="p-3">
                        {book.image && (
                          <img
                            src={book.image}
                            alt={book.title}
                            className="h-14 w-12 rounded object-cover"
                          />
                        )}
                      </td>

                      <td className="p-3">{book.id}</td>
                      <td className="p-3 font-medium">{book.title}</td>
                      <td className="p-3">{book.author}</td>
                      <td className="p-3">
                        {formatCurrency(book.price)}
                      </td>
                      <td className="p-3">{book.stock}</td>
                      <td className="p-3">
                        {statusBadge(
                          Boolean(book.isActive) ? "Active" : "Inactive"
                        )}
                      </td>

                      <td className="p-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => openEditForm(book)}
                            className="rounded bg-yellow-500 px-3 py-2 text-xs text-white"
                          >
                            Edit
                          </button>

                          <button
                            onClick={() => handleDelete(book.id)}
                            className="rounded bg-red-600 px-3 py-2 text-xs text-white"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {books.length === 0 && !loading && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-stone-500">
                        No books found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

       

        {tab === "users" && (
          <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 font-serif text-2xl font-bold text-stone-900">
              Users Management
            </h2>

            <p className="mb-6 text-sm text-stone-500">
              Total registered users: {users.length}
            </p>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[650px] text-left">
                <thead className="bg-stone-100 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Role</th>
                    <th className="p-3">Joined Date</th>
                  </tr>
                </thead>

                <tbody>
                  {users.map((user) => (
                    <tr key={user.id} className="border-b border-stone-100">
                      <td className="p-3">{user.id}</td>
                      <td className="p-3 font-medium">{user.name}</td>
                      <td className="p-3">{user.email}</td>
                      <td className="p-3">
                        {statusBadge(user.role)}
                      </td>
                      <td className="p-3">
                        {formatDate(user.created_at)}
                      </td>
                    </tr>
                  ))}

                  {users.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-8 text-center text-stone-500">
                        No users found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        

        {tab === "orders" && (
          <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 font-serif text-2xl font-bold text-stone-900">
              Orders Management
            </h2>

            <p className="mb-6 text-sm text-stone-500">
              Total orders: {orders.length}
            </p>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[1000px] text-left">
                <thead className="bg-stone-100 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Items</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Order Status</th>
                    <th className="p-3">Payment</th>
                    <th className="p-3">Date</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr
                      key={order.id}
                      className="border-b border-stone-100 align-top"
                    >
                      <td className="p-3 font-semibold">#{order.id}</td>

                      <td className="p-3">
                        {order.full_name || "-"}
                        <p className="text-xs text-stone-500">
                          User ID: {order.user_id}
                        </p>
                      </td>

                      <td className="p-3">{order.phone || "-"}</td>

                      <td className="p-3">
                        {order.items?.map((item) => (
                          <p key={item.id} className="mb-1 text-sm">
                            {item.title} × {item.quantity}
                          </p>
                        ))}
                      </td>

                      <td className="p-3 font-semibold">
                        {formatCurrency(order.total_amount)}
                      </td>

                      <td className="p-3">
                        {statusBadge(order.order_status)}
                      </td>

                      <td className="p-3">
                        {statusBadge(order.payment_status)}
                      </td>

                      <td className="p-3">
                        {formatDate(order.created_at)}
                      </td>
                    </tr>
                  ))}

                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-stone-500">
                        No orders found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

   

        {tab === "payments" && (
          <section className="rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
            <h2 className="mb-2 font-serif text-2xl font-bold text-stone-900">
              Payments Management
            </h2>

            <p className="mb-6 text-sm text-stone-500">
              Payment details associated with customer orders.
            </p>

            <div className="mb-6 grid gap-4 sm:grid-cols-3">
              <div className="rounded-lg bg-stone-50 p-5">
                <p className="text-sm text-stone-500">Total Payments</p>
                <h3 className="mt-2 text-2xl font-bold">
                  {orders.length}
                </h3>
              </div>

              <div className="rounded-lg bg-green-50 p-5">
                <p className="text-sm text-green-700">
                  Successful Payments
                </p>
                <h3 className="mt-2 text-2xl font-bold text-green-800">
                  {paidOrders.length}
                </h3>
              </div>

              <div className="rounded-lg bg-yellow-50 p-5">
                <p className="text-sm text-yellow-700">
                  Pending Payments
                </p>
                <h3 className="mt-2 text-2xl font-bold text-yellow-800">
                  {orders.filter(
                    (order) =>
                      order.payment_status?.toLowerCase() === "pending"
                  ).length}
                </h3>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[950px] text-left">
                <thead className="bg-stone-100 text-xs uppercase text-stone-500">
                  <tr>
                    <th className="p-3">Order ID</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3">Amount</th>
                    <th className="p-3">Payment Method</th>
                    <th className="p-3">Payment Status</th>
                    <th className="p-3">Razorpay Order ID</th>
                    <th className="p-3">Payment ID</th>
                  </tr>
                </thead>

                <tbody>
                  {orders.map((order) => (
                    <tr key={order.id} className="border-b border-stone-100">
                      <td className="p-3">#{order.id}</td>
                      <td className="p-3">{order.full_name || "-"}</td>

                      <td className="p-3 font-semibold">
                        {formatCurrency(order.total_amount)}
                      </td>

                      <td className="p-3 capitalize">
                        {order.payment_method || "-"}
                      </td>

                      <td className="p-3">
                        {statusBadge(order.payment_status)}
                      </td>

                      <td className="p-3 text-xs">
                        {order.razorpay_order_id || "-"}
                      </td>

                      <td className="p-3 text-xs">
                        {order.razorpay_payment_id || "-"}
                      </td>
                    </tr>
                  ))}

                  {orders.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-stone-500">
                        No payment records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
