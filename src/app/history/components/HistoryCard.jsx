import Link from "next/link";
import BadgeSesi, { badgePeran, badgeWaktu } from "@/components/sesi/BadgeSesi";
import WaktuSesi from "@/components/sesi/WaktuSesi";

// Kartu riwayat: pola kartu Task 3 (stretched link, ring fokus di kartu).
// Versi minimal di scope Task 5, tanpa jarak/durasi.

export default function HistoryCard({ session: s, now }) {
  // Satu badge saja: status waktu dulu, lalu Penuh. Riwayat tidak menampilkan badge host/sudah join.
  const badge = badgeWaktu(s, now) || badgePeran({ isFull: s.participantCount >= s.maxParticipants });
  const ended = s.hasEnded;
  return (
    <li
      className={`card relative flex min-w-0 flex-col gap-2 transition hover:border-sky-300 hover:shadow-md has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-sky-500 has-[:focus-visible]:border-sky-500 ${ended ? "bg-slate-50" : ""}`}
    >
      <div className="flex min-w-0 items-start justify-between gap-2">
        <h4
          className={`min-w-0 text-base font-semibold line-clamp-2 break-words ${ended ? "text-slate-700" : "text-slate-900"}`}
        >
          {s.title}
        </h4>
        <BadgeSesi jenis={badge} />
      </div>
      <p className="flex min-w-0 items-start gap-1.5 text-sm text-slate-600">
        <span aria-hidden="true">📍</span>
        <span className="truncate">{s.locationName}</span>
      </p>
      <p className="flex min-w-0 items-start gap-1.5 text-sm text-slate-600">
        <span aria-hidden="true">🗓</span>
        <span className="min-w-0">
          <WaktuSesi date={s.date} durationMinutes={s.durationMinutes} />
        </span>
      </p>
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {s.participantCount}/{s.maxParticipants} orang
        </span>
        <Link
          href={`/events/${s.id}`}
          aria-label={`Lihat detail: ${s.title}`}
          className="self-end inline-flex items-center gap-1 min-h-11 text-sm font-semibold text-sky-700 hover:underline focus-visible:underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
        >
          Lihat detail <span aria-hidden="true">→</span>
        </Link>
      </div>
    </li>
  );
}
