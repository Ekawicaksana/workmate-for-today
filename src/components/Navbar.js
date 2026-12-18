"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { signOut, useSession } from "next-auth/react";

// Navbar tinggi tetap 64 px (D5, B10-1). Di bawah 768 px item login masuk ke panel "Menu"
// yang menimpa konten, jadi konten tidak terdorong saat sesi dimuat.
const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const itemDesktop = `inline-flex items-center min-h-11 px-3 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900 ${ring}`;
const itemPanel = `flex min-h-11 w-full items-center rounded-lg px-3 text-base font-medium text-slate-800 hover:bg-slate-100 ${ring}`;
const aktif = "font-semibold text-sky-700";
const primary = `inline-flex items-center min-h-11 px-4 rounded-lg text-sm font-semibold text-white bg-sky-600 hover:bg-sky-700 ${ring} focus-visible:ring-offset-2`;

// I10-1: nama berisi spasi saja → awalan email.
export function namaDepan(user) {
  const nama = (user?.name ?? "").trim();
  const dariEmail = (user?.email ?? "").split("@")[0].trim();
  return (nama || dariEmail).split(/\s+/)[0] || "Akun";
}

const LINKS = [
  { href: "/dashboard", teks: "Sesi terdekat", teksPanel: "Sesi terdekat" },
  { href: "/events/new", teks: "Buat sesi", teksPanel: "+ Buat sesi" },
  { href: "/history", teks: "Riwayat", teksPanel: "Riwayat" },
];

export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const loggedIn = status === "authenticated";
  const [buka, setBuka] = useState(false);
  const [pathSaatBuka, setPathSaatBuka] = useState(pathname);
  const tombolRef = useRef(null);
  const wadahRef = useRef(null);

  // Tutup saat pindah halaman.
  if (buka && pathSaatBuka !== pathname) {
    setBuka(false);
    setPathSaatBuka(pathname);
  }

  // Tutup dengan Esc (fokus kembali ke tombol Menu) atau klik di luar panel.
  useEffect(() => {
    if (!buka) return undefined;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setBuka(false);
        tombolRef.current?.focus();
      }
    };
    const onDown = (e) => {
      if (!wadahRef.current?.contains(e.target)) setBuka(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [buka]);

  const toggle = () => {
    setPathSaatBuka(pathname);
    setBuka((b) => !b);
  };
  const tutup = () => setBuka(false);
  const keluar = () => signOut({ callbackUrl: "/login" });
  const isAktif = (href) => pathname === href || pathname.startsWith(`${href}/`);
  const namaLengkap = session?.user?.name?.trim() || session?.user?.email || "";

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-slate-200 bg-white">
      <div ref={wadahRef} className="mx-auto flex h-full max-w-[980px] items-center justify-between px-4 md:px-6">
        <Link href="/" className={`inline-flex min-h-11 items-center rounded-lg font-bold text-slate-900 ${ring}`}>
          Workmate for Today
        </Link>

        {loggedIn && (
          <>
            <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  aria-current={isAktif(l.href) ? "page" : undefined}
                  className={`${itemDesktop} ${isAktif(l.href) ? aktif : ""}`}
                >
                  {l.teks}
                </Link>
              ))}
              <span className="max-w-[10rem] truncate px-2 text-sm text-slate-500" title={namaLengkap}>
                Hai, {namaDepan(session.user)}
              </span>
              <button type="button" onClick={keluar} className={itemDesktop}>
                Keluar
              </button>
            </nav>

            <button
              ref={tombolRef}
              type="button"
              onClick={toggle}
              aria-expanded={buka}
              aria-controls="menu-utama"
              className={`inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 md:hidden ${ring}`}
            >
              <span aria-hidden="true">{buka ? "✕" : "☰"}</span>
              {buka ? "Tutup" : "Menu"}
            </button>
            {/* Panel tepat setelah tombol di DOM: Tab berikutnya masuk ke item pertama. */}
            <nav
              id="menu-utama"
              aria-label="Menu utama"
              hidden={!buka}
              className="absolute inset-x-0 top-16 z-40 border-b border-slate-200 bg-white px-4 py-3 shadow-lg md:hidden"
            >
              <p className="truncate px-3 pb-1 text-sm text-slate-500" title={namaLengkap}>
                Hai, {namaDepan(session.user)}
              </p>
              <ul role="list" className="flex flex-col">
                {LINKS.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      onClick={tutup}
                      aria-current={isAktif(l.href) ? "page" : undefined}
                      className={`${itemPanel} ${isAktif(l.href) ? aktif : ""}`}
                    >
                      {l.teksPanel}
                    </Link>
                  </li>
                ))}
                <li className="my-1 border-t border-slate-200" aria-hidden="true" />
                <li>
                  <button type="button" onClick={keluar} className={itemPanel}>
                    Keluar
                  </button>
                </li>
              </ul>
            </nav>
          </>
        )}

        {status === "unauthenticated" && pathname !== "/login" && (
          <Link href="/login" className={primary}>
            Masuk
          </Link>
        )}
      </div>
    </header>
  );
}
