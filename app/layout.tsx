
import type { Metadata } from "next";
import "./globals.css";

import Navbar from "../components/Navbar";

export const metadata: Metadata = {
  title: "BookStall — Curated Independent Bookstore",
  description: "Handpicked technical and classic books",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen flex flex-col">
     
        <Navbar />

        <main className="flex-1">
          {children}
        </main>

      </body>
    </html>
  );
}
