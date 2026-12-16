// Format waktu sesi: satu-satunya tempat (I12-3). Locale id-ID.
// `tz` kosong = zona waktu perangkat. Isi `tz` hanya untuk render server (lihat WaktuSesi).

export const ZONA_AWAL = "Asia/Jakarta";

const zona = (tz) => (tz ? { timeZone: tz } : {});

const GAYA_TANGGAL = {
  pendek: { weekday: "short", day: "numeric", month: "short", year: "numeric" }, // Rab, 16 Des 2026
  panjang: { weekday: "long", day: "numeric", month: "long", year: "numeric" }, // Rabu, 16 Desember 2026
  tanpaTahun: { weekday: "short", day: "numeric", month: "short" }, // Rab, 16 Des
  hariBulan: { day: "numeric", month: "short" }, // 16 Des
};

export function formatJam(date, tz) {
  return new Date(date).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", ...zona(tz) });
}

export function formatTanggal(date, gaya = "pendek", tz) {
  return new Date(date).toLocaleDateString("id-ID", { ...GAYA_TANGGAL[gaya], ...zona(tz) });
}

// Hari kalender yang sama di zona yang sama (YYYY-MM-DD).
const hariSama = (a, b, tz) => a.toLocaleDateString("en-CA", zona(tz)) === b.toLocaleDateString("en-CA", zona(tz));

// "09.00–11.00", atau lintas hari "22.00 – Kam, 17 Des 01.00".
export function formatRentangJam(date, durationMinutes, tz) {
  const mulai = new Date(date);
  const selesai = new Date(mulai.getTime() + durationMinutes * 60000);
  if (hariSama(mulai, selesai, tz)) return `${formatJam(mulai, tz)}–${formatJam(selesai, tz)}`;
  return `${formatJam(mulai, tz)} – ${formatTanggal(selesai, "tanpaTahun", tz)} ${formatJam(selesai, tz)}`;
}

// "Rab, 16 Des 2026 · 09.00–11.00"
export function formatWaktuSesi(date, durationMinutes, tz) {
  return `${formatTanggal(date, "pendek", tz)} · ${formatRentangJam(date, durationMinutes, tz)}`;
}

// "2 jam", "1,5 jam"
export function formatDurasi(minutes) {
  return `${new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(minutes / 60)} jam`;
}

// "16 Des, 09.00"
export function formatBergabung(date, tz) {
  return `${formatTanggal(date, "hariBulan", tz)}, ${formatJam(date, tz)}`;
}
