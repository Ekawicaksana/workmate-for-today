// Badge sesi: satu-satunya tempat teks, warna, dan aturan badge (I12-3).
// Tanpa "use client", jadi bisa dipakai di server component (/history) dan client component.

const NADA = {
  sky: "bg-sky-100 text-sky-800",
  emerald: "bg-emerald-100 text-emerald-800",
  slate: "bg-slate-200 text-slate-700",
  amber: "bg-amber-100 text-amber-800",
};

export const JENIS_BADGE = {
  selesai: { nada: "slate", teks: "Selesai" },
  berlangsung: { nada: "amber", teks: "Sedang berlangsung" },
  penuh: { nada: "slate", teks: "Penuh" },
  host: { nada: "sky", teks: "Sesi kamu" },
  sudahJoin: { nada: "emerald", teks: "Kamu sudah join ✓" },
};

// Status waktu: "selesai" | "berlangsung" | null.
export function badgeWaktu(sesi, now = new Date()) {
  if (sesi.hasEnded) return "selesai";
  if (new Date(sesi.date).getTime() <= now.getTime()) return "berlangsung";
  return null;
}

// Status peran/kuota, yang pertama cocok: "host" | "sudahJoin" | "penuh" | null.
export function badgePeran(sesi) {
  if (sesi.isHost) return "host";
  if (sesi.alreadyJoined) return "sudahJoin";
  if (sesi.isFull) return "penuh";
  return null;
}

export default function BadgeSesi({ jenis }) {
  const b = JENIS_BADGE[jenis];
  if (!b) return null;
  return <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${NADA[b.nada]}`}>{b.teks}</span>;
}
