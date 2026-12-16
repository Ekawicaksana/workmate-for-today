"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// Catatan: .grid/.card/.btn lama di globals.css ada di luar @layer (mis. .grid = 12 kolom),
// jadi utility yang bentrok pakai akhiran ! Tailwind v4.

// Event dari tombol Location di Header → cari ulang.
export const REFRESH_EVENT = "workmate:refresh-location";
// Event ke Header supaya tombol Location ikut disabled/"Mencari…".
export const STATE_EVENT = "workmate:location-state";

const DEFAULT_RADIUS_KM = 50;
const PAGE_SIZE = 10;
const GPS_OPTIONS = { enableHighAccuracy: false, timeout: 15000, maximumAge: 60000 };

const GEO_ERRORS = {
  denied: {
    text: "Izin lokasi ditolak. Aktifkan izin lokasi di browser untuk melihat sesi terdekat.",
    help: "Klik ikon gembok di kolom alamat → Izin situs → Lokasi → Izinkan.",
  },
  unavailable: {
    text: "Lokasimu tidak bisa ditemukan. Pastikan layanan lokasi (GPS) di perangkat aktif, lalu coba lagi.",
  },
  timeout: { text: "Pencarian lokasi terlalu lama. Coba lagi." },
};

const btnRetry =
  "btn bg-white! text-sky-700! border! border-sky-500! min-h-11 hover:bg-sky-50! focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const btnPrimary = "btn w-full justify-center min-h-11 md:w-auto";
const linkAll = "text-sm font-medium text-sky-700 underline underline-offset-2";
const errorBox = "rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800";

const fmtNumber = (n) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(n);

function formatDistance(km) {
  if (typeof km !== "number" || Number.isNaN(km)) return "";
  if (km < 1) return `${Math.round((km * 1000) / 10) * 10} m`;
  return `${fmtNumber(km)} km`;
}

function formatDuration(minutes) {
  return `${fmtNumber(minutes / 60)} jam`;
}

function formatTimeRange(date, durationMinutes) {
  const d = new Date(date);
  const end = new Date(d.getTime() + durationMinutes * 60000);
  const dayOpts = { weekday: "short", day: "numeric", month: "short", year: "numeric" };
  const tgl = (x) => x.toLocaleDateString("id-ID", dayOpts);
  const jam = (x) => x.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });
  if (d.toDateString() === end.toDateString()) return `${tgl(d)} · ${jam(d)}–${jam(end)}`;
  return `${tgl(d)} · ${jam(d)} – ${tgl(end)} ${jam(end)}`;
}

function Badge({ tone, children }) {
  const tones = {
    sky: "bg-sky-100 text-sky-800",
    emerald: "bg-emerald-100 text-emerald-800",
    slate: "bg-slate-200 text-slate-700",
    amber: "bg-amber-100 text-amber-800",
  };
  return (
    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${tones[tone]}`}>
      {children}
    </span>
  );
}

function SessionCard({ s }) {
  let main = null;
  if (s.isHost) main = <Badge tone="sky">Sesi kamu</Badge>;
  else if (s.alreadyJoined) main = <Badge tone="emerald">Kamu sudah join ✓</Badge>;
  else if (s.isFull) main = <Badge tone="slate">Penuh</Badge>;
  const ongoing = new Date(s.date).getTime() <= Date.now();

  return (
    <li
      className="card relative flex flex-col gap-2 transition hover:border-sky-300! hover:shadow-md! has-[:focus-visible]:ring-2! has-[:focus-visible]:ring-sky-500! has-[:focus-visible]:border-sky-500!"
      data-testid="session-card"
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-base font-semibold text-slate-900 line-clamp-2">{s.title}</h3>
        {main}
      </div>
      {ongoing && (
        <div>
          <Badge tone="amber">Sedang berlangsung</Badge>
        </div>
      )}
      <p className="flex items-start gap-1.5 text-sm text-slate-600 min-w-0">
        <span aria-hidden="true">📍</span>
        <span className="truncate">{s.locationName}</span>
      </p>
      <p className="flex items-start gap-1.5 text-sm text-slate-600">
        <span aria-hidden="true">🗓</span>
        <span>
          {formatTimeRange(s.date, s.durationMinutes)} ({formatDuration(s.durationMinutes)})
        </span>
      </p>
      <div className="flex flex-wrap gap-2">
        <span
          className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700"
          data-testid="distance"
        >
          {formatDistance(s.distanceKm)}
        </span>
        <span
          className={`inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700 ${s.isFull ? "opacity-70" : ""}`}
        >
          {s.participantCount}/{s.maxParticipants} orang
        </span>
      </div>
      <Link
        href={`/events/${s.id}`}
        aria-label={`Detail Activity: ${s.title}`}
        className="self-end inline-flex items-center gap-1 min-h-11 text-sm font-semibold text-sky-700 hover:underline focus-visible:underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
      >
        Detail Activity <span aria-hidden="true">→</span>
      </Link>
    </li>
  );
}

function Skeleton() {
  return (
    <li className="card animate-pulse motion-reduce:animate-none flex flex-col gap-3" aria-hidden="true">
      <div className="h-4 w-3/4 rounded bg-slate-200" />
      <div className="h-4 w-1/2 rounded bg-slate-200" />
      <div className="flex justify-between">
        <div className="h-4 w-1/3 rounded bg-slate-200" />
        <div className="h-4 w-1/5 rounded bg-slate-200" />
      </div>
    </li>
  );
}

export default function NearbySessions() {
  // phase: init | idle (S1) | loading (S2) | geoError (S3a-c) | unsupported (S3d) | serverError (S5) | done (S4/S6)
  const [phase, setPhase] = useState("init");
  const [geoError, setGeoError] = useState(null);
  const [sessions, setSessions] = useState(null);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [status, setStatus] = useState("");

  const coordsRef = useRef(null);
  const busyRef = useRef(false);
  const focusAfterRef = useRef(false);
  const titleRef = useRef(null);

  const fetchSessions = useCallback(async (coords) => {
    setPhase("loading");
    setStatus("Mencari sesi di sekitarmu…");
    try {
      const res = await fetch("/api/events/nearby", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(coords),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data?.sessions;
      if (!Array.isArray(list)) throw new Error("Respons tidak valid");
      const radius = typeof data?.radiusKm === "number" ? data.radiusKm : DEFAULT_RADIUS_KM;
      setRadiusKm(radius);
      setSessions(list);
      setVisible(PAGE_SIZE);
      setPhase("done");
      setStatus(
        list.length
          ? `${list.length} sesi ditemukan dalam ${fmtNumber(radius)} km.`
          : `Belum ada sesi dalam radius ${fmtNumber(radius)} km.`,
      );
    } catch {
      setPhase("serverError");
      setStatus("");
    } finally {
      busyRef.current = false;
    }
  }, []);

  const locate = useCallback(
    ({ fresh = false, focus = false } = {}) => {
      if (busyRef.current) return;
      if (typeof navigator === "undefined" || !navigator.geolocation || !window.isSecureContext) {
        setPhase("unsupported");
        return;
      }
      busyRef.current = true;
      focusAfterRef.current = focus;
      setPhase("loading");
      setStatus("Mencari sesi di sekitarmu…");
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
          coordsRef.current = coords;
          fetchSessions(coords);
        },
        (err) => {
          busyRef.current = false;
          const kind = err?.code === 1 ? "denied" : err?.code === 3 ? "timeout" : "unavailable";
          setGeoError(kind);
          setPhase("geoError");
          // Pesan error diumumkan oleh role="alert"; status dikosongkan supaya tidak dobel.
          setStatus("");
        },
        fresh ? { ...GPS_OPTIONS, maximumAge: 0 } : GPS_OPTIONS,
      );
    },
    [fetchSessions],
  );

  const retryServer = () => {
    if (busyRef.current) return;
    focusAfterRef.current = true;
    if (!coordsRef.current) return locate({ focus: true });
    busyRef.current = true;
    fetchSessions(coordsRef.current);
  };

  // Mulai: cari otomatis hanya kalau izin sudah granted (D2).
  useEffect(() => {
    let cancelled = false;
    if (!navigator.geolocation || !window.isSecureContext) {
      setPhase("unsupported");
      return;
    }
    if (!navigator.permissions?.query) {
      setPhase("idle");
      return;
    }
    navigator.permissions
      .query({ name: "geolocation" })
      .then((p) => {
        if (cancelled) return;
        if (p.state === "granted") locate();
        else if (p.state === "denied") {
          setGeoError("denied");
          setPhase("geoError");
        } else setPhase("idle");
      })
      .catch(() => !cancelled && setPhase("idle"));
    return () => {
      cancelled = true;
    };
  }, [locate]);

  // Tombol Location di Header.
  useEffect(() => {
    const onRefresh = () => locate({ fresh: true, focus: true });
    window.addEventListener(REFRESH_EVENT, onRefresh);
    return () => window.removeEventListener(REFRESH_EVENT, onRefresh);
  }, [locate]);

  // Kabari Header soal state tombol Location.
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent(STATE_EVENT, {
        detail: { busy: phase === "loading", unsupported: phase === "unsupported" },
      }),
    );
  }, [phase]);

  // Pindahkan fokus ke judul setelah pencarian dari Location / Coba lagi selesai.
  useEffect(() => {
    if (phase !== "loading" && phase !== "init" && focusAfterRef.current) {
      focusAfterRef.current = false;
      titleRef.current?.focus();
    }
  }, [phase]);

  const loading = phase === "loading";
  const hasOld = loading && Array.isArray(sessions) && sessions.length > 0;
  const radiusText = `${fmtNumber(radiusKm)} km`;

  let body = null;
  if (phase === "init") {
    body = null;
  } else if (phase === "idle") {
    body = (
      <div className="card mt-4 flex flex-col items-center gap-3 text-center md:flex-row md:items-center md:gap-4 md:text-left">
        <span className="text-3xl" aria-hidden="true">📍</span>
        <div className="flex-1">
          <p className="font-semibold text-slate-900">Temukan sesi kerja bareng di sekitarmu</p>
          <p className="small mt-1">
            Kami pakai lokasimu sekali untuk mencari sesi dalam radius {radiusText}. Lokasimu tidak disimpan.
          </p>
        </div>
        <button type="button" className={btnPrimary} onClick={() => locate()}>
          Tampilkan sesi di sekitarku
        </button>
      </div>
    );
  } else if (loading && !hasOld) {
    body = (
      <>
        <p className="small mt-1 flex items-center gap-2" aria-hidden="true">
          <span className="inline-block animate-spin motion-reduce:animate-none">⟳</span>
          Mencari sesi di sekitarmu…
        </p>
        <ul role="list" aria-busy="true" className="mt-4 grid grid-cols-1! gap-4 md:grid-cols-2!">
          <Skeleton />
          <Skeleton />
          <Skeleton />
        </ul>
      </>
    );
  } else if (phase === "geoError") {
    const e = GEO_ERRORS[geoError] || GEO_ERRORS.unavailable;
    body = (
      <div role="alert" className={`${errorBox} mt-4 flex flex-col gap-3`}>
        <div>
          <p>
            <span aria-hidden="true">⚠ </span>
            {e.text}
          </p>
          {e.help && <p className="mt-1 text-xs text-red-700">{e.help}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button type="button" className={btnRetry} onClick={() => locate({ fresh: true, focus: true })}>
            Coba lagi
          </button>
          <Link href="/" className={linkAll}>
            Lihat semua sesi <span aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    );
  } else if (phase === "unsupported") {
    body = (
      <div role="alert" className={`${errorBox} mt-4 flex flex-col gap-3`}>
        <p>
          <span aria-hidden="true">⚠ </span>Browser kamu tidak mendukung lokasi.
        </p>
        <Link href="/" className={linkAll}>
          Lihat semua sesi <span aria-hidden="true">→</span>
        </Link>
      </div>
    );
  } else if (phase === "serverError") {
    body = (
      <div role="alert" className={`${errorBox} mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between`}>
        <p>
          <span aria-hidden="true">⚠ </span>Sesi terdekat gagal dimuat. Periksa koneksi lalu coba lagi.
        </p>
        <button type="button" className={btnRetry} onClick={retryServer}>
          Coba lagi
        </button>
      </div>
    );
  } else if (sessions && sessions.length === 0) {
    body = (
      <div className="card mt-4 flex flex-col items-center gap-3 text-center md:flex-row md:gap-4 md:text-left">
        <span className="text-3xl" aria-hidden="true">☕</span>
        <div className="flex-1">
          <p className="font-semibold text-slate-900">Belum ada sesi dalam radius {radiusText}.</p>
          <p className="small mt-1">Jadi yang pertama! Buat sesi dan ajak orang di sekitarmu.</p>
        </div>
        <Link href="/events/new" className={btnPrimary}>
          + Buat sesi
        </Link>
      </div>
    );
  } else if (sessions) {
    const shown = sessions.slice(0, visible);
    body = (
      <>
        {hasOld ? (
          <p className="small mt-1">Memperbarui…</p>
        ) : (
          <p className="small mt-1">
            {sessions.length} sesi dalam {radiusText} · terdekat dulu
          </p>
        )}
        <ul
          role="list"
          aria-busy={hasOld ? "true" : "false"}
          className={`mt-4 grid grid-cols-1! gap-4 md:grid-cols-2! ${hasOld ? "opacity-60" : ""}`}
        >
          {shown.map((s) => (
            <SessionCard key={s.id} s={s} />
          ))}
        </ul>
        {sessions.length > visible && (
          <div className="mt-4 flex justify-center">
            <button type="button" className={btnRetry} onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Tampilkan lebih banyak
            </button>
          </div>
        )}
      </>
    );
  }

  return (
    <section aria-labelledby="nearby-title" className="w-full scroll-mt-4" id="sesi-terdekat">
      <h2
        id="nearby-title"
        ref={titleRef}
        tabIndex={-1}
        className="text-xl font-bold text-slate-900 focus:outline-none"
      >
        Sesi WFC/WFA di Sekitarmu
      </h2>
      <p role="status" aria-live="polite" className="sr-only">
        {status}
      </p>
      {body}
    </section>
  );
}
