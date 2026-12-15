import { prisma } from "@/lib/db";

// Aturan sesi bersama untuk API dan halaman server.
export const DURATION_OPTIONS = [60, 90, 120, 180, 240, 360, 480];
export const MAX_DURATION_MINUTES = Math.max(...DURATION_OPTIONS);
export const MIN_PARTICIPANTS = 2;
export const MAX_PARTICIPANTS = 20;
export const UPCOMING_LIMIT = 50;

/** Waktu selesai sesi (date + durationMinutes). */
export function eventEndsAt(event) {
  return new Date(new Date(event.date).getTime() + event.durationMinutes * 60_000);
}

/** true kalau sesi sudah selesai pada `now`. */
export function hasEventEnded(event, now = new Date()) {
  return eventEndsAt(event).getTime() <= now.getTime();
}

/**
 * Filter kasar untuk Prisma: sesi yang mungkin belum selesai.
 * SQLite tidak bisa menghitung date + durationMinutes di query, jadi
 * ambil date > now - durasi maksimum, lalu cek akhir sesi di JS
 * dengan hasEventEnded().
 */
export function notEndedRoughWhere(now = new Date()) {
  return {
    date: { gt: new Date(now.getTime() - MAX_DURATION_MINUTES * 60_000) },
  };
}

const PUBLIC_EVENT_SELECT = {
  id: true,
  title: true,
  date: true,
  durationMinutes: true,
  locationName: true,
  maxParticipants: true,
  desiredBackground: true,
  createdBy: { select: { id: true, name: true } },
  _count: { select: { participants: true } },
};

function toPublicEvent(e) {
  return {
    id: e.id,
    title: e.title,
    date: e.date,
    durationMinutes: e.durationMinutes,
    locationName: e.locationName,
    maxParticipants: e.maxParticipants,
    desiredBackground: e.desiredBackground,
    participantCount: e._count.participants,
    createdBy: { id: e.createdBy.id, name: e.createdBy.name },
  };
}

/**
 * Sesi yang belum selesai, urut dari waktu mulai terdekat, maks `limit`.
 * Aman untuk publik: data user hanya createdBy { id, name }.
 */
export async function listUpcomingEvents({ limit = UPCOMING_LIMIT, now = new Date() } = {}) {
  // 1) Sesi yang sudah mulai tapi mungkin masih berjalan (jumlahnya kecil).
  const running = await prisma.event.findMany({
    where: { date: { ...notEndedRoughWhere(now).date, lte: now } },
    orderBy: { date: "asc" },
    select: PUBLIC_EVENT_SELECT,
  });
  // 2) Sesi yang belum mulai (pasti belum selesai).
  const future = await prisma.event.findMany({
    where: { date: { gt: now } },
    orderBy: { date: "asc" },
    take: limit,
    select: PUBLIC_EVENT_SELECT,
  });
  return [...running.filter((e) => !hasEventEnded(e, now)), ...future]
    .slice(0, limit)
    .map(toPublicEvent);
}

const isBlank = (v) => v === undefined || v === null || (typeof v === "string" && v.trim() === "");

function toNumber(v) {
  if (typeof v === "number") return v;
  if (typeof v === "string" && v.trim() !== "") return Number(v);
  return NaN;
}

/**
 * Validasi body POST /api/events.
 * @returns {{ data: object, fields: null } | { data: null, fields: Record<string, string> }}
 */
export function validateCreateEvent(body, now = new Date()) {
  const fields = {};
  const data = {};
  const b = body && typeof body === "object" ? body : {};

  // title: wajib, 3–100
  if (isBlank(b.title) || typeof b.title !== "string") {
    fields.title = "Judul wajib diisi.";
  } else {
    const t = b.title.trim();
    if (t.length < 3) fields.title = "Judul minimal 3 karakter.";
    else if (t.length > 100) fields.title = "Judul maksimal 100 karakter.";
    else data.title = t;
  }

  // date: wajib, ISO, di masa depan
  if (isBlank(b.date) || typeof b.date !== "string") {
    fields.date = "Waktu mulai wajib diisi.";
  } else {
    const d = new Date(b.date);
    if (Number.isNaN(d.getTime())) fields.date = "Format waktu mulai tidak valid.";
    else if (d.getTime() <= now.getTime()) fields.date = "Waktu mulai harus setelah sekarang.";
    else data.date = d;
  }

  // durationMinutes: dari daftar
  const dur = toNumber(b.durationMinutes);
  if (!DURATION_OPTIONS.includes(dur)) fields.durationMinutes = "Pilih durasi dari daftar.";
  else data.durationMinutes = dur;

  // locationName: wajib, 2–100
  if (isBlank(b.locationName) || typeof b.locationName !== "string") {
    fields.locationName = "Nama tempat wajib diisi.";
  } else {
    const n = b.locationName.trim();
    if (n.length < 2) fields.locationName = "Nama tempat minimal 2 karakter.";
    else if (n.length > 100) fields.locationName = "Nama tempat maksimal 100 karakter.";
    else data.locationName = n;
  }

  // locationAddress: opsional, maks 200
  if (isBlank(b.locationAddress)) data.locationAddress = null;
  else if (typeof b.locationAddress !== "string") fields.locationAddress = "Alamat tidak valid.";
  else if (b.locationAddress.trim().length > 200) fields.locationAddress = "Alamat maksimal 200 karakter.";
  else data.locationAddress = b.locationAddress.trim();

  // maxParticipants: wajib, bulat 2–20 (termasuk host)
  if (isBlank(b.maxParticipants)) {
    fields.maxParticipants = "Kapasitas wajib diisi.";
  } else {
    const m = toNumber(b.maxParticipants);
    if (!Number.isInteger(m) || m < MIN_PARTICIPANTS || m > MAX_PARTICIPANTS) {
      fields.maxParticipants = "Kapasitas harus 2 sampai 20 orang.";
    } else data.maxParticipants = m;
  }

  // desiredBackground: opsional, maks 100
  if (isBlank(b.desiredBackground)) data.desiredBackground = null;
  else if (typeof b.desiredBackground !== "string") fields.desiredBackground = "Maksimal 100 karakter.";
  else if (b.desiredBackground.trim().length > 100) fields.desiredBackground = "Maksimal 100 karakter.";
  else data.desiredBackground = b.desiredBackground.trim();

  // latitude / longitude: wajib, number, dalam rentang
  for (const [key, min, max] of [["latitude", -90, 90], ["longitude", -180, 180]]) {
    const v = b[key];
    if (isBlank(v)) fields[key] = "Lokasi wajib diambil untuk membuat sesi.";
    else if (typeof v !== "number" || !Number.isFinite(v) || v < min || v > max) {
      fields[key] = "Lokasi tidak valid. Ambil ulang lokasi.";
    } else data[key] = v;
  }

  return Object.keys(fields).length ? { data: null, fields } : { data, fields: null };
}
