"use client";

import { signOut } from "next-auth/react";
import Link from "next/link";

export default function Sidebar({ className = "" }) {
  return (
    <aside
      className={`flex flex-col justify-between h-screen p-6 bg-blue-50 border-r-4 border-blue-300 ${className}`}
    >
      <div>
        <nav className="flex flex-col space-y-4 text-gray-700">
          <Link href="/dashboard">Your Session</Link>
          <span
            className="text-gray-400 cursor-not-allowed"
            aria-disabled="true"
          >
            Group Chat{" "}
            <span className="ml-1 text-xs bg-gray-200 rounded px-1.5 py-0.5">
              Segera
            </span>
          </span>
          <Link href="/history">Session History</Link>
          <span
            className="text-gray-400 cursor-not-allowed"
            aria-disabled="true"
          >
            Profile{" "}
            <span className="ml-1 text-xs bg-gray-200 rounded px-1.5 py-0.5">
              Segera
            </span>
          </span>
        </nav>
      </div>
      <button
        onClick={() => signOut({ callbackUrl: "/login" })}
        className="mt-10 border border-gray-300 px-4 py-2 rounded hover:bg-gray-100 text-sm"
      >
        Log Out
      </button>
    </aside>
  );
}
