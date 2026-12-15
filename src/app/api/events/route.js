import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { listUpcomingEvents, validateCreateEvent } from "@/lib/events";

export const dynamic = "force-dynamic";

// GET /api/events — publik. Sesi yang belum selesai, urut waktu mulai, maks 50.
export async function GET() {
  try {
    const events = await listUpcomingEvents();
    return NextResponse.json({ events });
  } catch (err) {
    console.error("GET /api/events gagal:", err);
    return NextResponse.json({ error: "Terjadi kesalahan di server" }, { status: 500 });
  }
}

// POST /api/events — wajib login. Host otomatis jadi peserta pertama.
export async function POST(req) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login dulu" }, { status: 401 });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body harus JSON" }, { status: 400 });
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Body harus JSON" }, { status: 400 });
  }

  const { data, fields } = validateCreateEvent(body);
  if (fields) {
    return NextResponse.json({ error: "Data tidak valid", fields }, { status: 400 });
  }

  try {
    const event = await prisma.$transaction(async (tx) => {
      const created = await tx.event.create({
        data: { ...data, createdById: user.id },
        select: {
          id: true,
          title: true,
          date: true,
          durationMinutes: true,
          locationName: true,
          locationAddress: true,
          maxParticipants: true,
          desiredBackground: true,
        },
      });
      await tx.participation.create({
        data: { eventId: created.id, userId: user.id },
      });
      return created;
    });
    return NextResponse.json(event, { status: 201 });
  } catch (err) {
    // P2003: user di token tidak ada lagi di database (mis. DB direset).
    if (err?.code === "P2003") {
      return NextResponse.json({ error: "Silakan login dulu" }, { status: 401 });
    }
    console.error("POST /api/events gagal:", err);
    return NextResponse.json({ error: "Terjadi kesalahan di server" }, { status: 500 });
  }
}
