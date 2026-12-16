import { prisma } from "@/lib/db";
import { hasEventEnded } from "@/lib/events";

// Riwayat sesi milik satu user. Dipakai GET /api/users/me/participations
// dan halaman server /history, supaya aturan dan urutannya sama.

const EVENT_SELECT = {
  id: true,
  title: true,
  date: true,
  durationMinutes: true,
  locationName: true,
  maxParticipants: true,
  _count: { select: { participants: true } },
};

function toItem(event, now) {
  return {
    id: event.id,
    title: event.title,
    date: event.date,
    durationMinutes: event.durationMinutes,
    locationName: event.locationName,
    participantCount: event._count.participants,
    maxParticipants: event.maxParticipants,
    hasEnded: hasEventEnded(event, now),
  };
}

/**
 * Urutan: sesi yang belum selesai (akan datang/berjalan) dulu, date naik;
 * lalu sesi yang sudah selesai, date turun (terbaru dulu).
 */
export function sortHistory(items) {
  const time = (item) => new Date(item.date).getTime();
  const active = items.filter((i) => !i.hasEnded).sort((a, b) => time(a) - time(b));
  const ended = items.filter((i) => i.hasEnded).sort((a, b) => time(b) - time(a));
  return [...active, ...ended];
}

/**
 * Riwayat user: { hosted, joined }.
 * hosted = sesi yang dibuat user; joined = sesi yang diikuti selain yang dia host.
 * Tidak berisi data user lain.
 */
export async function getUserHistory(userId, now = new Date()) {
  if (!userId) return { hosted: [], joined: [] };

  const [hostedEvents, joinedEvents] = await Promise.all([
    prisma.event.findMany({
      where: { createdById: userId },
      select: EVENT_SELECT,
    }),
    prisma.event.findMany({
      where: {
        createdById: { not: userId },
        participants: { some: { userId } },
      },
      select: EVENT_SELECT,
    }),
  ]);

  return {
    hosted: sortHistory(hostedEvents.map((e) => toItem(e, now))),
    joined: sortHistory(joinedEvents.map((e) => toItem(e, now))),
  };
}
