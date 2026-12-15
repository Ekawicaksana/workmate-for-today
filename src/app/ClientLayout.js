"use client";
import { SessionProvider } from "next-auth/react";
import { usePathname } from "next/navigation";
import Navbar from "@/components/Navbar";

export default function ClientLayout({ children }) {
  const pathname = usePathname();
  const showNavbar = !pathname.startsWith("/dashboard");

  return (
    <SessionProvider>
      {showNavbar && <Navbar />}
      <div className="container">{children}</div>
    </SessionProvider>
  );
}
