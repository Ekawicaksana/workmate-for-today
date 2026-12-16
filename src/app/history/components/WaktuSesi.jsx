"use client";
import { useEffect, useState } from "react";

// Waktu sesi untuk server component (D9).
// Render awal (server + hidrasi) memakai Asia/Jakarta supaya HTML sama,
// lalu diformat ulang dengan zona waktu perangkat, seperti halaman lain.
const AWAL = "Asia/Jakarta";

export function formatWaktuSesi(date, durationMinutes, timeZone) {
  const mulai = new Date(date);
  const selesai = new Date(mulai.getTime() + durationMinutes * 60000);
  const tz = timeZone ? { timeZone } : {};
  const tgl = (x) =>
    x.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", year: "numeric", ...tz });
  const tglPendek = (x) => x.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short", ...tz });
  const jam = (x) => x.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", ...tz });
  const hari = (x) => x.toLocaleDateString("en-CA", tz); // YYYY-MM-DD di zona yang sama
  if (hari(mulai) === hari(selesai)) return `${tgl(mulai)} · ${jam(mulai)}–${jam(selesai)}`;
  return `${tgl(mulai)} · ${jam(mulai)} – ${tglPendek(selesai)} ${jam(selesai)}`;
}

export default function WaktuSesi({ date, durationMinutes }) {
  const [timeZone, setTimeZone] = useState(AWAL);
  useEffect(() => {
    setTimeZone(undefined); // zona waktu perangkat
  }, []);
  const iso = new Date(date).toISOString();
  return <time dateTime={iso}>{formatWaktuSesi(iso, durationMinutes, timeZone)}</time>;
}
