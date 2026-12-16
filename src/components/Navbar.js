"use client";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

// Target sentuh 44 px + penanda fokus keyboard yang jelas (pelajaran B9-1).
const item =
  "inline-flex items-center min-h-11 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const primary =
  "inline-flex items-center min-h-11 px-4 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2";

function shortName(user) {
  const raw = (user?.name || user?.email?.split("@")[0] || "").trim();
  return raw.split(/\s+/)[0] || "Akun";
}

export default function Navbar() {
  const { data: session, status } = useSession();
  const loggedIn = status === "authenticated";

  return (
    <div className="navbar">
      <div className="navbar-inner flex-wrap gap-y-1">
        <Link href="/" className="inline-flex items-center min-h-11 rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500">
          <b>Workmate for Today</b>
        </Link>
        {/* Saat status "loading" area kanan dikosongkan (tinggi tetap) supaya tombol tidak berkedip. */}
        <nav aria-label="Navigasi utama" className="flex flex-wrap items-center gap-1 min-h-11">
          {loggedIn && (
            <>
              <Link href="/events/new" className={item}>
                Buat WFC/WFA
              </Link>
              <Link href="/history" className={item}>
                History
              </Link>
              <span
                className="max-w-[10rem] truncate px-2 text-sm text-slate-500"
                title={session.user?.name || session.user?.email || ""}
              >
                Hai, {shortName(session.user)}
              </span>
              <button type="button" onClick={() => signOut({ callbackUrl: "/login" })} className={item}>
                Keluar
              </button>
            </>
          )}
          {status === "unauthenticated" && (
            <Link href="/login" className={primary}>
              Masuk
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
