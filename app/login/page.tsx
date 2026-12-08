"use client";

import React, { useState, FormEvent } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const router = useRouter();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const url = isRegister ? "/api/auth/register" : "/api/auth/login";
    const payload = isRegister
      ? { name, email, password }
      : { email, password };

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    const data = await res.json();
    if (!res.ok) {
      alert(data.message || "Authentication failed");
      return;
    }

    alert(data.message);


    const userRole = data.user?.role || data.role;

    if (userRole === "admin") {
      router.push("/admin");
    } else {
      router.push("/books");
    }
    router.refresh();
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="bg-white p-7 sm:p-9 rounded-xl border border-stone-200 shadow-sm w-full max-w-md">
        <div className="text-center mb-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-amber-800 font-semibold">
            Member Access
          </p>
          <h1 className="font-serif-editorial text-2xl sm:text-3xl font-bold text-stone-900 mt-1">
            {isRegister ? "Join BookStall" : "Welcome Back"}
          </h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <div>
              <label className="block text-xs font-semibold text-stone-700 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-stone-300 rounded-md px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-stone-300 rounded-md px-3.5 py-2.5 text-sm outline-none focus:border-stone-900"
            />
          </div>

          <button
            type="submit"
            className="w-full bg-stone-900 hover:bg-amber-800 text-[#FAF8F5] text-xs font-semibold uppercase tracking-wider py-3 rounded-md transition-colors mt-2"
          >
            {isRegister ? "Create Account" : "Sign In"}
          </button>
        </form>

        <p className="text-center text-xs text-stone-500 mt-6">
          {isRegister ? "Already have an account?" : "New to BookStall?"}{" "}
          <button
            type="button"
            onClick={() => setIsRegister(!isRegister)}
            className="text-amber-800 font-semibold hover:underline"
          >
            {isRegister ? "Sign In" : "Create Account"}
          </button>
        </p>
      </div>
    </div>
  );
}
