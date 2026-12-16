import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { hasEventEnded, notEndedRoughWhere } from "@/lib/events";
import {
  NEARBY_LIMIT,
  NEARBY_RADIUS_KM,
  boundingBoxWhere,
  haversineKm,
  isCoordinate,
} from "@/lib/geo";

export const dynamic = "force-dynamic";

// POST /api/events/nearby — publik. Sesi belum selesai dalam radius, urut jarak.
export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body harus JSON" }, { status: 400 });
  }

  const { latitude, longitude } = body && typeof body === "object" ? body : {};
  const fields = {};
  if (!isCoordinate(latitude, -90, 90)) fields.latitude = "Latitude harus angka -90 sampai 90.";
  if (!isCoordinate(longitude, -180, 180)) fields.longitude = "Longitude harus angka -180 sampai 180.";
  if (Object.keys(fields).length) {
    return NextResponse.json({ error: "Koordinat tidak valid", fields }, { status: 400 });
  }

  try {
    const now = new Date();
    const user = await getCurrentUser();

    const candidates = await prisma.event.findMany({
      where: {
        AND: [boundingBoxWhere(latitude, longitude, NEARBY_RADIUS_KM), notEndedRoughWhere(now)],
      },
      select: {
        id: true,
        title: true,
        locationName: true,
        date: true,
        durationMinutes: true,
        latitude: true,
        longitude: true,
        maxParticipants: true,
        createdById: true,
        _count: { select: { participants: true } },
      },
    });

    const nearby = candidates
      .filter((e) => !hasEventEnded(e, now))
      .map((e) => ({ e, distance: haversineKm(latitude, longitude, e.latitude, e.longitude) }))
      .filter(({ distance }) => distance <= NEARBY_RADIUS_KM)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, NEARBY_LIMIT);

    let joinedIds = new Set();
    if (user && nearby.length) {
      const joins = await prisma.participation.findMany({
        where: { userId: user.id, eventId: { in: nearby.map(({ e }) => e.id) } },
        select: { eventId: true },
      });
      joinedIds = new Set(joins.map((j) => j.eventId));
    }

    const sessions = nearby.map(({ e, distance }) => {
      const participantCount = e._count.participants;
      return {
        id: e.id,
        title: e.title,
        locationName: e.locationName,
        date: e.date,
        durationMinutes: e.durationMinutes,
        distanceKm: Math.round(distance * 10) / 10,
        participantCount,
        maxParticipants: e.maxParticipants,
        isFull: participantCount >= e.maxParticipants,
        alreadyJoined: joinedIds.has(e.id),
        isHost: !!user && e.createdById === user.id,
      };
    });

    return NextResponse.json({ radiusKm: NEARBY_RADIUS_KM, sessions });
  } catch (err) {
    console.error("POST /api/events/nearby gagal:", err);
    return NextResponse.json({ error: "Terjadi kesalahan di server" }, { status: 500 });
  }
}
