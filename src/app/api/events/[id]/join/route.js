import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

// Error yang sengaja dilempar di dalam transaksi supaya di-rollback.
class JoinError extends Error {
  constructor(status, error, code) {
    super(error);
    this.status = status;
    this.body = code ? { error, code } : { error };
  }
}

const NOT_FOUND = () => new JoinError(404, "Sesi tidak ditemukan", "NOT_FOUND");
const STARTED = () => new JoinError(400, "Sesi sudah dimulai", "STARTED");
const ALREADY_JOINED = () => new JoinError(409, "Kamu sudah bergabung di sesi ini", "ALREADY_JOINED");
const FULL = () => new JoinError(409, "Kuota sesi sudah penuh", "FULL");
const IS_HOST = () =>
  new JoinError(400, "Penyelenggara tidak bisa keluar dari sesinya sendiri", "IS_HOST");
const NOT_JOINED = () => new JoinError(409, "Kamu belum bergabung di sesi ini", "NOT_JOINED");

// Kode Prisma/SQLite saat database sedang dikunci request lain.
const LOCK_CODES = new Set(["P2034", "P2028", "P1008"]);
const isLockError = (err) =>
  LOCK_CODES.has(err?.code) || /database is locked|SQLITE_BUSY|timed out/i.test(String(err?.message));

const MAX_ATTEMPTS = 3;

async function joinOnce(eventId, userId) {
  return prisma.$transaction(
    async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        select: { id: true, date: true, maxParticipants: true },
      });
      if (!event) throw NOT_FOUND();
      if (event.date.getTime() <= Date.now()) throw STARTED();

      const existing = await tx.participation.findUnique({
        where: { eventId_userId: { eventId, userId } },
        select: { id: true },
      });
      if (existing) throw ALREADY_JOINED();

      const before = await tx.participation.count({ where: { eventId } });
      if (before >= event.maxParticipants) throw FULL();

      // P2002 (unique eventId+userId) ditangkap di luar → 409 sudah join.
      await tx.participation.create({ data: { eventId, userId } });

      // Hitung ulang di transaksi yang sama; lewat kuota → rollback.
      const after = await tx.participation.count({ where: { eventId } });
      if (after > event.maxParticipants) throw FULL();
      return after;
    },
    { maxWait: 5000, timeout: 10000 }
  );
}

// Keluar: hapus baris Participation (bukan tandai "keluar") supaya unique
// eventId+userId tidak menghalangi gabung lagi. deleteMany atomik: dua request
// keluar bersamaan → hanya satu yang menghapus, yang lain 409.
async function leaveOnce(eventId, userId) {
  return prisma.$transaction(
    async (tx) => {
      const event = await tx.event.findUnique({
        where: { id: eventId },
        select: { id: true, date: true, createdById: true },
      });
      if (!event) throw NOT_FOUND();
      if (event.date.getTime() <= Date.now()) throw STARTED();
      if (event.createdById === userId) throw IS_HOST();

      const { count } = await tx.participation.deleteMany({ where: { eventId, userId } });
      if (count === 0) throw NOT_JOINED();

      return tx.participation.count({ where: { eventId } });
    },
    { maxWait: 5000, timeout: 10000 }
  );
}

// Jalankan fn dengan retry saat DB terkunci; JoinError → respons { error, code }.
async function runWithRetry(label, fn, okStatus) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      const participantCount = await fn();
      return NextResponse.json({ ok: true, participantCount }, { status: okStatus });
    } catch (err) {
      if (err instanceof JoinError) {
        return NextResponse.json(err.body, { status: err.status });
      }
      if (err?.code === "P2002") {
        return NextResponse.json(ALREADY_JOINED().body, { status: 409 });
      }
      // User di token tidak ada lagi di DB (mis. DB direset).
      if (err?.code === "P2003") {
        return NextResponse.json({ error: "Silakan login dulu" }, { status: 401 });
      }
      if (isLockError(err)) {
        if (attempt < MAX_ATTEMPTS) {
          await new Promise((r) => setTimeout(r, 50 * attempt + Math.random() * 50));
          continue;
        }
        console.warn(`${label}: database sibuk setelah retry:`, err?.code || err?.message);
        return NextResponse.json(
          { error: "Server sedang sibuk, coba lagi sebentar", code: "BUSY" },
          { status: 503 }
        );
      }
      console.error(`${label} gagal:`, err);
      return NextResponse.json({ error: "Terjadi kesalahan di server" }, { status: 500 });
    }
  }
}

// POST /api/events/[id]/join — wajib login. User hanya dari session.
export async function POST(_req, { params }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login dulu" }, { status: 401 });
  }
  const { id } = await params;
  const eventId = String(id);

  return runWithRetry("POST /api/events/[id]/join", () => joinOnce(eventId, user.id), 201);
}

// DELETE /api/events/[id]/join — wajib login. Keluar dari sesi sebelum mulai.
export async function DELETE(_req, { params }) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login dulu" }, { status: 401 });
  }
  const { id } = await params;
  const eventId = String(id);
  return runWithRetry("DELETE /api/events/[id]/join", () => leaveOnce(eventId, user.id), 200);
}
