"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useZonaWaktu } from "@/components/sesi/WaktuSesi";
import { formatTanggal } from "@/components/sesi/waktu";
import { REFRESH_EVENT, STATE_EVENT } from "./NearbySessions";

const ring = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2";

// Header dashboard (D4): judul + tanggal id-ID, tombol Perbarui lokasi dan Buat sesi (44 px).
export default function Header() {
  const tz = useZonaWaktu();
  const [loc, setLoc] = useState({ busy: false, unsupported: false });

  useEffect(() => {
    const onState = (e) => setLoc(e.detail || { busy: false, unsupported: false });
    window.addEventListener(STATE_EVENT, onState);
    return () => window.removeEventListener(STATE_EVENT, onState);
  }, []);

  const hariIni = formatTanggal(new Date(), "panjang", tz);

  const onLocation = () => {
    window.dispatchEvent(new Event(REFRESH_EVENT));
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("sesi-terdekat")
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-end md:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Kerja bareng hari ini</h1>
        {/* Tanggal server (Asia/Jakarta) bisa beda detik/zona dengan perangkat; diperbarui setelah hidrasi. */}
        <p className="text-sm text-slate-600" suppressHydrationWarning>
          {hariIni}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 md:flex md:gap-3">
        <button
          type="button"
          onClick={onLocation}
          disabled={loc.busy || loc.unsupported}
          className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 text-center text-sm font-semibold leading-tight text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500 ${ring}`}
        >
          <span aria-hidden="true">📍</span>
          {loc.busy ? "Mencari…" : "Perbarui lokasi"}
        </button>
        <Link href="/events/new" className={`btn min-h-11 justify-center text-sm ${ring}`}>
          + Buat sesi
        </Link>
      </div>
    </div>
  );
}
