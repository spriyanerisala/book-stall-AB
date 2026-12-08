
/* eslint-disable react-hooks/set-state-in-effect */

"use client";

import React, { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Script from "next/script";

interface CartItem {
  cartItemId: number;
  bookId: number;
  title: string;
  author: string;
  description?: string;
  price: number;
  category?: string;
  image: string | null;
  stock: number;
  isbn?: string | null;
  quantity: number;
  subtotal: number;
}

declare global {
  interface Window {
    Razorpay: new (options: unknown) => {
      on: (event: string, handler: (response: any) => void) => void;
      open: () => void;
    };
  }
}

function CartPage() {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [razorpayLoaded, setRazorpayLoaded] = useState(false);

  const router = useRouter();

  const [shippingAddress, setShippingAddress] = useState({
    fullName: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    pincode: "",
  });

  

  const fetchCart = async () => {
    try {
      setLoading(true);

      const res = await fetch("/api/cart");
      const data = await res.json();

      if (res.ok) {
        setItems(data.items || []);
      } else {
        setItems([]);
        alert(data.message || "Failed to load cart");
      }
    } catch (error) {
      console.error("Cart fetch error:", error);
      alert("Unable to load cart");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);



  const handleRemoveItem = async (bookId: number) => {
    try {
      const res = await fetch("/api/cart", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ bookId }),
      });

      const data = await res.json();

      if (res.ok) {
        await fetchCart();
      } else {
        alert(data.message || "Unable to remove item");
      }
    } catch (error) {
      console.error("Remove cart error:", error);
      alert("Something went wrong");
    }
  };



  const handleRazorpayCheckout = async (e: FormEvent) => {
    e.preventDefault();

    if (!razorpayLoaded || !window.Razorpay) {
      alert("Payment system is still loading. Please try again.");
      return;
    }

    if (items.length === 0) {
      alert("Your cart is empty");
      return;
    }

    setProcessing(true);

    try {
      const res = await fetch("/api/payment/create-order", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ shippingAddress }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.message || "Failed to initiate payment");
      }

      const options = {
        key: data.key,
        amount: data.amount,
        currency: data.currency,
        name: "BookStall",
        description: "Book Purchase",
        order_id: data.razorpayOrderId,

        handler: async function (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) {
          try {
            const verifyRes = await fetch("/api/payment/verify", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                orderId: data.orderId,
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              }),
            });

            const verifyData = await verifyRes.json();

            if (verifyRes.ok) {
              alert("Payment Successful! Order Confirmed.");
              router.push("/orders");
            } else {
              alert(
                verifyData.message || "Payment verification failed"
              );
            }
          } catch (error) {
            console.error("Payment verification error:", error);
            alert("Unable to verify payment. Please contact support.");
          } finally {
            setProcessing(false);
          }
        },

        prefill: {
          name: shippingAddress.fullName,
          contact: shippingAddress.phone,
        },

        theme: {
          color: "#1c1917",
        },

        modal: {
          ondismiss: function () {
            setProcessing(false);
          },
        },
      };

      const rzp = new window.Razorpay(options);

      rzp.on("payment.failed", function (response: any) {
        alert(
          response?.error?.description ||
            "Payment failed. Please try again."
        );
        setProcessing(false);
      });

      rzp.open();
    } catch (error: unknown) {
      console.error("Checkout error:", error);

      alert(
        error instanceof Error
          ? error.message
          : "Something went wrong during checkout"
      );

      setProcessing(false);
    }
  };



  const totalAmount = items.reduce(
    (sum, item) => sum + Number(item.subtotal),
    0
  );


  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        strategy="afterInteractive"
        onLoad={() => setRazorpayLoaded(true)}
        onError={() => {
          alert("Unable to load Razorpay payment system");
        }}
      />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">

        <h1 className="font-serif text-2xl sm:text-3xl font-bold text-stone-900 mb-6">
          Your Reading Bag
        </h1>

        {loading ? (
          <p className="text-stone-500 text-sm">
            Loading your bag...
          </p>
        ) : items.length === 0 ? (
          <div className="bg-white p-10 rounded-lg border border-stone-200 text-center space-y-4">
            <p className="text-stone-500 text-sm">
              Your bag is currently empty.
            </p>

            <Link
              href="/books"
              className="inline-block bg-stone-900 text-white text-xs font-semibold uppercase tracking-wider px-5 py-2.5 rounded-md"
            >
              Browse Books
            </Link>
          </div>
        ) : (
          <form
            onSubmit={handleRazorpayCheckout}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8"
          >

         

            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-3">

                {items.map((item) => (
                  <div
                    key={item.cartItemId}
                    className="bg-white p-4 rounded-lg border border-stone-200 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">

                      <img
                        src={
                          item.image ||
                          "https://placehold.co/100x140"
                        }
                        alt={item.title || "Book"}
                        width={100}
                        height={140}
                        className="w-16 h-22 object-cover rounded-sm"
                      />

                      <div>
                        <h3 className="font-serif font-bold text-stone-900">
                          {item.title}
                        </h3>

                        <p className="text-xs text-stone-500 italic">
                          by {item.author}
                        </p>

                        <p className="text-sm font-semibold text-amber-800 mt-1">
                          ₹{Number(item.price).toFixed(2)} × {item.quantity}
                        </p>

                        <p className="text-sm font-medium text-stone-700">
                          Subtotal: ₹{Number(item.subtotal).toFixed(2)}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.bookId)}
                      className="text-xs text-stone-500 hover:text-red-700 px-3 py-1.5 border border-stone-200 rounded-md"
                    >
                      Remove
                    </button>
                  </div>
                ))}

              </div>

            

              <div className="bg-white p-6 rounded-lg border border-stone-200 space-y-4">

                <h2 className="font-serif text-lg font-bold text-stone-900 border-b pb-2">
                  Shipping Address
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">

                  <input
                    type="text"
                    placeholder="Full Name *"
                    required
                    value={shippingAddress.fullName}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        fullName: e.target.value,
                      })
                    }
                    className="border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />

                  <input
                    type="tel"
                    placeholder="Phone Number *"
                    required
                    pattern="[0-9]{10}"
                    maxLength={10}
                    value={shippingAddress.phone}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        phone: e.target.value,
                      })
                    }
                    className="border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />

                </div>

                <input
                  type="text"
                  placeholder="House No, Street, Landmark *"
                  required
                  value={shippingAddress.address}
                  onChange={(e) =>
                    setShippingAddress({
                      ...shippingAddress,
                      address: e.target.value,
                    })
                  }
                  className="w-full border border-stone-300 rounded-md px-3 py-2 text-sm"
                />

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

                  <input
                    type="text"
                    placeholder="City *"
                    required
                    value={shippingAddress.city}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        city: e.target.value,
                      })
                    }
                    className="border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />

                  <input
                    type="text"
                    placeholder="State *"
                    required
                    value={shippingAddress.state}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        state: e.target.value,
                      })
                    }
                    className="border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />

                  <input
                    type="text"
                    placeholder="Pincode *"
                    required
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={shippingAddress.pincode}
                    onChange={(e) =>
                      setShippingAddress({
                        ...shippingAddress,
                        pincode: e.target.value,
                      })
                    }
                    className="border border-stone-300 rounded-md px-3 py-2 text-sm"
                  />

                </div>
              </div>
            </div>

     

            <div className="lg:col-span-5">
              <div className="bg-white p-6 rounded-lg border border-stone-200 lg:sticky lg:top-24">

                <h2 className="font-serif text-xl font-bold text-stone-900 mb-6">
                  Order Summary
                </h2>

                <div className="space-y-4">

                  <div className="flex justify-between text-sm text-stone-600">
                    <span>Subtotal</span>
                    <span>₹{totalAmount.toFixed(2)}</span>
                  </div>

                  <div className="flex justify-between text-sm text-stone-600">
                    <span>Shipping</span>
                    <span className="text-green-700 font-medium">
                      Free
                    </span>
                  </div>

                  <div className="border-t border-stone-200 pt-4 flex justify-between">
                    <span className="font-bold text-stone-900">
                      Total
                    </span>

                    <span className="font-bold text-xl text-stone-900">
                      ₹{totalAmount.toFixed(2)}
                    </span>
                  </div>

                  <button
                    type="submit"
                    disabled={processing || !razorpayLoaded}
                    className="w-full bg-stone-900 hover:bg-stone-800 disabled:bg-stone-400 disabled:cursor-not-allowed text-white font-semibold text-sm py-3 rounded-md transition-colors"
                  >
                    {processing
                      ? "Processing..."
                      : !razorpayLoaded
                      ? "Loading Payment..."
                      : `Pay ₹${totalAmount.toFixed(2)} with Razorpay`}
                  </button>

                  <p className="text-xs text-center text-stone-500">
                    Secure payment powered by Razorpay.
                  </p>

                  <Link
                    href="/books"
                    className="block text-center text-sm text-stone-600 hover:text-stone-900 underline"
                  >
                    Continue Shopping
                  </Link>

                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </>
  );
}

export default CartPage;