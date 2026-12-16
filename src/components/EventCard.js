import Link from "next/link";
import { BarisBadge, badgePeran, badgeWaktu } from "@/components/sesi/BadgeSesi";
import WaktuSesi from "@/components/sesi/WaktuSesi";
import { formatDurasi } from "@/components/sesi/waktu";

// Kartu sesi halaman depan: pola kartu yang sama dengan dashboard/riwayat
// (badge di baris sendiri, D9; waktu dari komponen bersama, I19-1).
export default function EventCard({ event, now }) {
  const current = event.participantCount ?? event.participants?.length ?? 0;
  const isFull = current >= event.maxParticipants;
  return (
    <li className="card relative flex min-w-0 flex-col gap-2 transition hover:border-sky-300 hover:shadow-md has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-sky-500 has-[:focus-visible]:border-sky-500">
      <h3 className="text-base font-semibold text-slate-900 line-clamp-2 break-words">{event.title}</h3>
      <BarisBadge jenis={[badgeWaktu(event, now), badgePeran({ isFull })]} />
      <p className="flex min-w-0 items-start gap-1.5 text-sm text-slate-600">
        <span aria-hidden="true">📍</span>
        <span className="truncate">{event.locationName}</span>
      </p>
      <p className="flex min-w-0 items-start gap-1.5 text-sm text-slate-600">
        <span aria-hidden="true">🗓</span>
        <span className="min-w-0">
          <WaktuSesi date={event.date} durationMinutes={event.durationMinutes} /> ({formatDurasi(event.durationMinutes)})
        </span>
      </p>
      {event.desiredBackground && (
        <p className="text-sm text-slate-600 break-words">Latar belakang: {event.desiredBackground}</p>
      )}
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {current}/{event.maxParticipants} orang
        </span>
        <Link
          href={`/events/${event.id}`}
          aria-label={`Lihat detail: ${event.title}`}
          className="inline-flex items-center gap-1 min-h-11 text-sm font-semibold text-sky-700 hover:underline focus-visible:underline after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
        >
          Lihat detail <span aria-hidden="true">→</span>
        </Link>
      </div>
    </li>
  );
}
