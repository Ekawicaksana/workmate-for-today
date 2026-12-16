"use client";
import { useSyncExternalStore } from "react";
import { ZONA_AWAL, formatBergabung, formatRentangJam, formatTanggal, formatWaktuSesi } from "./waktu";

// Zona waktu untuk tampilan (D9): saat render server dan hidrasi pakai Asia/Jakarta
// supaya HTML sama, sesudahnya zona perangkat. Komponen yang baru dipasang di klien
// (mis. setelah fetch) langsung memakai zona perangkat, tanpa kedip.
const tanpaLangganan = () => () => {};
const zonaPerangkat = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const zonaServer = () => ZONA_AWAL;

export function useZonaWaktu() {
  return useSyncExternalStore(tanpaLangganan, zonaPerangkat, zonaServer);
}

const FORMAT = {
  // "Rab, 16 Des 2026 · 09.00–11.00"
  ringkas: (iso, dur, tz) => formatWaktuSesi(iso, dur, tz),
  // "Rabu, 16 Desember 2026"
  tanggalPanjang: (iso, _dur, tz) => formatTanggal(iso, "panjang", tz),
  // "09.00–11.00" atau "22.00 – Kam, 17 Des 01.00"
  rentangJam: (iso, dur, tz) => formatRentangJam(iso, dur, tz),
  // "16 Des, 09.00"
  bergabung: (iso, _dur, tz) => formatBergabung(iso, tz),
};

export default function WaktuSesi({ date, durationMinutes, format = "ringkas", className }) {
  const tz = useZonaWaktu();
  const iso = new Date(date).toISOString();
  const teks = (FORMAT[format] || FORMAT.ringkas)(iso, durationMinutes, tz);
  return (
    <time dateTime={iso} className={className}>
      {teks}
    </time>
  );
}
