
"use client";

import React, { useEffect, useState } from "react";

interface OrderItem {
  id?: number;
  book_id?: number;
  title: string;
  quantity: number;
  price: number;
}

interface Order {
  id: number;
  user_id: number;
  total_amount: number | string;
  order_status: string;
  payment_status?: string;
  created_at: string;
  full_name?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
  items: OrderItem[];
}

function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await fetch("/api/orders");
        const data = await res.json();

        if (!res.ok) {
          throw new Error(data.message || "Unable to fetch orders");
        }

        setOrders(data.orders || []);
      } catch (err) {
        console.error("Fetch orders error:", err);
        setError(
          err instanceof Error ? err.message : "Unable to load orders"
        );
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8 sm:py-12">

      <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-stone-900 mb-6">
        Order History
      </h1>

      {loading ? (
        <p className="text-stone-500 text-sm">
          Loading orders...
        </p>
      ) : error ? (
        <div className="bg-red-50 text-red-700 p-5 rounded-lg">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white p-10 rounded-lg border border-stone-200 text-center text-stone-500 text-sm">
          You haven&apos;t placed any orders yet.
        </div>
      ) : (
        <div className="space-y-4">

          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white p-5 sm:p-6 rounded-lg border border-stone-200"
            >

           

              <div className="flex flex-wrap justify-between items-center border-b border-stone-100 pb-3 mb-3 gap-2">

                <div className="text-xs text-stone-500">
                  Order ID:{" "}
                  <span className="font-mono font-semibold text-stone-800">
                    #{order.id}
                  </span>
                </div>

                <span className="text-[11px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-amber-50 text-amber-900 border border-amber-200">
                  {order.order_status || "Pending"}
                </span>

              </div>

            

              <div className="text-sm text-stone-600 mb-4 space-y-1">
                <p>
                  Customer: {order.full_name}
                </p>
                <p>
                  Phone: {order.phone}
                </p>
                <p>
                  Address: {order.address}, {order.city}, {order.state} - {order.pincode}
                </p>
              </div>

           

              <div className="space-y-2 text-sm text-stone-700 mb-4">

                <h3 className="font-semibold text-stone-900">
                  Ordered Books
                </h3>

                {order.items?.map((item, idx) => (
                  <div
                    key={item.id ?? `${order.id}-${idx}`}
                    className="flex justify-between gap-3"
                  >
                    <span>
                      {item.title}
                      <span className="text-stone-400">
                        {" "}× {item.quantity}
                      </span>
                    </span>

                    <span className="font-medium">
                      ₹{(
                        Number(item.price) * Number(item.quantity)
                      ).toFixed(2)}
                    </span>
                  </div>
                ))}

              </div>

          

              <div className="flex flex-wrap justify-between items-center pt-3 border-t border-stone-100 text-xs sm:text-sm gap-2">

                <div className="text-stone-400">
                  Placed on:{" "}
                  {new Date(order.created_at).toLocaleDateString("en-IN")}
                </div>

                <div className="font-serif-editorial text-base font-bold text-stone-900">
                  Total: ₹{Number(order.total_amount).toFixed(2)}
                </div>

              </div>

              {order.payment_status && (
                <p className="text-xs text-stone-500 mt-2">
                  Payment: {order.payment_status}
                </p>
              )}

            </div>
          ))}

        </div>
      )}

    </div>
  );
}

export default OrdersPage;