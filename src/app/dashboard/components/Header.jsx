"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { REFRESH_EVENT, STATE_EVENT } from "./NearbySessions";

export default function Header() {
  const { data: session } = useSession();
  const userName = session?.user?.name || "";
  const [loc, setLoc] = useState({ busy: false, unsupported: false });

  useEffect(() => {
    const onState = (e) => setLoc(e.detail || { busy: false, unsupported: false });
    window.addEventListener(STATE_EVENT, onState);
    return () => window.removeEventListener(STATE_EVENT, onState);
  }, []);

  const currentDate = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const onLocation = () => {
    window.dispatchEvent(new Event(REFRESH_EVENT));
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    document
      .getElementById("sesi-terdekat")
      ?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  };

  return (
    <div className="flex justify-between items-center px-8 py-6 border-b-4 border-blue-300 bg-blue-50 shadow-md">
      <div>
        <h1 className="text-2xl font-bold mb-1">Hello, {userName}</h1>
        <p className="text-base text-gray-600">{currentDate}</p>
      </div>
      <div className="flex items-center space-x-4">
        <button
          type="button"
          onClick={onLocation}
          disabled={loc.busy || loc.unsupported}
          aria-label={loc.busy ? "Mencari… sesi di sekitarmu" : "Location: cari ulang sesi di sekitarmu"}
          className="inline-flex items-center gap-1.5 min-h-11 rounded-lg border border-slate-300 bg-white px-4 text-sm font-medium hover:bg-slate-100 disabled:opacity-60 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <span aria-hidden="true">📍</span>
          {loc.busy ? "Mencari…" : "Location"}
        </button>
        <Link
          href="/events/new"
          className="bg-black text-white rounded-full w-8 h-8 flex items-center justify-center text-lg hover:opacity-90"
          aria-label="Buat sesi baru"
        >
          +
        </Link>
      </div>
    </div>
  );
}
