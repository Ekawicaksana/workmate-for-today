import { PrismaClient } from "@prisma/client";

// Satu-satunya tempat membuat PrismaClient. Import lewat `@/lib/db`.
const globalForPrisma = globalThis;

// B11-1: SQLite di bawah beban join paralel.
// - socket_timeout (detik) = busy_timeout SQLite di Prisma: tunggu kunci sampai 5 detik, bukan langsung gagal.
// - connection_limit=1: transaksi tulis antre di Prisma. Dengan beberapa koneksi, transaksi yang baca
//   lalu tulis bisa gagal SQLITE_BUSY tanpa menunggu (snapshot sudah usang), apa pun busy_timeout-nya.
// Nilai yang sudah ada di DATABASE_URL tidak ditimpa.
const OPSI_SQLITE = { connection_limit: "1", socket_timeout: "5" };

function urlSqlite(url) {
  if (!url || !url.startsWith("file:")) return url;
  const [dasar, query = ""] = url.split("?");
  const params = new URLSearchParams(query);
  for (const [k, v] of Object.entries(OPSI_SQLITE)) if (!params.has(k)) params.set(k, v);
  return `${dasar}?${params.toString()}`;
}

function buatClient() {
  const url = urlSqlite(process.env.DATABASE_URL);
  const client = new PrismaClient(url ? { datasources: { db: { url } } } : undefined);
  // WAL: pembaca tidak memblokir penulis. Tersimpan di file DB, cukup sekali per proses.
  // busy_timeout juga diset lewat PRAGMA (ms) untuk koneksi yang sedang dipakai.
  client
    .$queryRawUnsafe("PRAGMA journal_mode = WAL;")
    .then(() => client.$queryRawUnsafe("PRAGMA busy_timeout = 5000;"))
    .catch((err) => console.warn("SQLite PRAGMA gagal:", err?.message));
  return client;
}

export const prisma = globalForPrisma.prisma || buatClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
