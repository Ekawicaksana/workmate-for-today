"use client";
import { SessionProvider } from "next-auth/react";
import Navbar from "@/components/Navbar";

// Navbar tampil di semua halaman, termasuk /dashboard (D2).
export default function ClientLayout({ session, children }) {
  return (
    <SessionProvider session={session}>
      <Navbar />
      <div className="container">{children}</div>
    </SessionProvider>
  );
}
