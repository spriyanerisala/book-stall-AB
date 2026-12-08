/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";

export default function Navbar() {
  const [user, setUser] = useState<{ name: string; role: string } | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) setUser(data.user || data);
      })
      .catch(() => setUser(null));
  }, [pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);


  if (pathname?.startsWith("/admin")) {
    return null;
  }

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setMobileMenuOpen(false);
    router.push("/login");
    router.refresh();
  };

  const navLinks = [
    { name: "Home", href: "/" },
    { name: "Catalog", href: "/books" },
    { name: "Bag / Cart", href: "/cart" },
    { name: "Orders", href: "/orders" },
  ];

  return (
    <header className="sticky top-0 z-50 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-stone-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 sm:h-20">
          
          <Link href="/" className="flex items-center gap-2.5 group">
            <span className="w-8 h-8 rounded-md bg-stone-900 text-[#FAF8F5] flex items-center justify-center font-serif font-bold text-lg group-hover:bg-amber-800 transition-colors">
              B
            </span>
            <div className="flex flex-col">
              <span className="font-serif text-xl sm:text-2xl font-bold tracking-tight text-stone-900 leading-none">
                BookStall
              </span>
              <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500 mt-0.5">
                Curated Reads
              </span>
            </div>
          </Link>

      
          <nav className="hidden md:flex items-center space-x-8">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`text-sm tracking-wide transition-colors relative py-1 ${
                    isActive
                      ? "text-amber-800 font-semibold"
                      : "text-stone-600 hover:text-stone-900 font-medium"
                  }`}
                >
                  {link.name}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-800 rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

       
          <div className="hidden md:flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-3">
                <span className="text-xs font-medium text-stone-700 bg-stone-200/70 px-3 py-1.5 rounded-full">
                  {user.name}{" "}
                  <span className="text-amber-800 font-semibold">
                    • {user.role}
                  </span>
                </span>
                <button
                  onClick={handleLogout}
                  className="text-xs font-semibold text-stone-600 hover:text-red-700 px-3 py-1.5 border border-stone-300 rounded-md hover:border-red-300 transition"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="bg-stone-900 hover:bg-amber-800 text-[#FAF8F5] px-5 py-2.5 rounded-md text-xs font-semibold tracking-wider uppercase transition-colors"
              >
                Sign In
              </Link>
            )}
          </div>

    
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label="Menu"
            className="md:hidden p-2 text-stone-800 hover:bg-stone-200/60 rounded-md"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M6 18L18 6M6 6l12 12" />
              ) : (
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} d="M4 6h16M4 12h16M4 18h16" />
              )}
            </svg>
          </button>
        </div>
      </div>

   
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#FAF8F5] border-t border-stone-200 px-4 pt-3 pb-6 space-y-3 shadow-lg">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={`block px-3 py-2.5 rounded-md text-base font-medium ${
                pathname === link.href
                  ? "bg-amber-50 text-amber-900 font-semibold"
                  : "text-stone-700 hover:bg-stone-100"
              }`}
            >
              {link.name}
            </Link>
          ))}

          <div className="pt-3 border-t border-stone-200">
            {user ? (
              <div className="space-y-3">
                <p className="px-3 text-xs text-stone-500">
                  Logged in as <strong className="text-stone-800">{user.name}</strong> ({user.role})
                </p>
                <button
                  onClick={handleLogout}
                  className="w-full py-2.5 border border-red-300 text-red-700 rounded-md text-sm font-semibold"
                >
                  Sign Out
                </button>
              </div>
            ) : (
              <Link
                href="/login"
                className="block w-full text-center bg-stone-900 text-white py-2.5 rounded-md text-sm font-semibold"
              >
                Sign In / Create Account
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
