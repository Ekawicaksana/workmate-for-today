import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasEventEnded } from "@/lib/events";

export const dynamic = "force-dynamic";

// GET /api/events/[id] — publik. Detail sesi + peserta (hanya id, name, image).
export async function GET(_req, { params }) {
  const { id } = await params;

  try {
    const [event, user] = await Promise.all([
      prisma.event.findUnique({
        where: { id: String(id) },
        select: {
          id: true,
          title: true,
          date: true,
          durationMinutes: true,
          locationName: true,
          locationAddress: true,
          latitude: true,
          longitude: true,
          maxParticipants: true,
          desiredBackground: true,
          createdBy: { select: { id: true, name: true, image: true } },
          participants: {
            orderBy: { joinedAt: "asc" },
            select: {
              joinedAt: true,
              user: { select: { id: true, name: true, image: true } },
            },
          },
        },
      }),
      getCurrentUser(),
    ]);

    if (!event) {
      return NextResponse.json({ error: "Sesi tidak ditemukan" }, { status: 404 });
    }

    const participants = event.participants.map((p) => ({
      id: p.user.id,
      name: p.user.name,
      image: p.user.image,
      joinedAt: p.joinedAt,
    }));
    const participantCount = participants.length;

    return NextResponse.json({
      id: event.id,
      title: event.title,
      date: event.date,
      durationMinutes: event.durationMinutes,
      locationName: event.locationName,
      locationAddress: event.locationAddress,
      latitude: event.latitude,
      longitude: event.longitude,
      maxParticipants: event.maxParticipants,
      desiredBackground: event.desiredBackground,
      createdBy: event.createdBy,
      participants,
      participantCount,
      isFull: participantCount >= event.maxParticipants,
      hasEnded: hasEventEnded(event),
      alreadyJoined: !!user && participants.some((p) => p.id === user.id),
      isHost: !!user && event.createdBy.id === user.id,
    });
  } catch (err) {
    console.error("GET /api/events/[id] gagal:", err);
    return NextResponse.json({ error: "Terjadi kesalahan di server" }, { status: 500 });
  }
}
