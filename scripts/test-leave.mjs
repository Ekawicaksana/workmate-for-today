// Uji DELETE /api/events/[id]/join (Sprint 2 Task 4, keluar dari sesi).
// Pakai (dari folder repo, server dev/start jalan):
//   BASE_URL=http://localhost:3417 DATABASE_URL=file:./dev.db node scripts/test-leave.mjs
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const B = process.env.BASE_URL || "http://localhost:3000";
let pass = 0, fail = 0;
const ok = (c, m, extra = "") => {
  c ? pass++ : fail++;
  console.log(`${c ? "PASS" : "FAIL"} ${m}${extra ? "  " + extra : ""}`);
};
const t = Date.now();
const emails = [];
const created = [];

async function user(tag, name = "User " + tag) {
  const email = `t10${tag}${t}@contoh.com`;
  emails.push(email);
  await fetch(B + "/api/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password: "rahasia123", name }),
  });
  const jar = {};
  const save = (r) =>
    (r.headers.getSetCookie?.() || []).forEach((c) => {
      const [kv] = c.split(";");
      const i = kv.indexOf("=");
      jar[kv.slice(0, i)] = kv.slice(i + 1);
    });
  const ck = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ");
  let r = await fetch(B + "/api/auth/csrf");
  save(r);
  const { csrfToken } = await r.json();
  r = await fetch(B + "/api/auth/callback/credentials", {
    method: "POST",
    redirect: "manual",
    headers: { "Content-Type": "application/x-www-form-urlencoded", cookie: ck() },
    body: new URLSearchParams({ csrfToken, email, password: "rahasia123", json: "true" }),
  });
  save(r);
  const cookie = ck();
  const s = await (await fetch(B + "/api/auth/session", { headers: { cookie } })).json();
  return { cookie, id: s.user.id, name, email };
}
const H = (u) => (u ? { cookie: u.cookie } : {});
const get = (id, u) => fetch(`${B}/api/events/${id}`, { headers: H(u) });
const join = (id, u) => fetch(`${B}/api/events/${id}/join`, { method: "POST", headers: H(u) });
const leave = (id, u) => fetch(`${B}/api/events/${id}/join`, { method: "DELETE", headers: H(u) });
const dbCount = (eventId) => prisma.participation.count({ where: { eventId } });

async function mkEvent(host, { max = 4, date = new Date(t + 24 * 3600e3), dur = 120, title = "Sesi" } = {}) {
  const e = await prisma.event.create({
    data: {
      title: `T10-${t}-${title}`, date, durationMinutes: dur, locationName: "Kopi Uji",
      locationAddress: "Jl. Uji 1", latitude: -6.2, longitude: 106.8, maxParticipants: max,
      desiredBackground: "Dev", createdById: host.id,
    },
  });
  await prisma.participation.create({ data: { eventId: e.id, userId: host.id } });
  created.push(e.id);
  return e;
}
const noStore = (r) => /private/.test(r.headers.get("cache-control") || "") && /no-store/.test(r.headers.get("cache-control") || "");
const secret = (body, u) => new RegExp(`${u.email}|password|token|@contoh`, "i").test(JSON.stringify(body));

try {
  const host = await user("host", "Host Uji");
  const a = await user("a", "Andi");
  const ev = await mkEvent(host, { max: 3 });

  // ---- 401
  let r = await leave(ev.id);
  let j = await r.json();
  ok(r.status === 401 && j.error === "Silakan login dulu" && Object.keys(j).join() === "error", "anonim → 401 {error}", JSON.stringify(j));
  ok(noStore(r), "401 Cache-Control private, no-store", r.headers.get("cache-control"));
  const ghost = await user("ghost");
  await prisma.user.delete({ where: { id: ghost.id } });
  r = await leave(ev.id, ghost);
  ok(r.status === 401, "user sudah dihapus (token lama) → 401");

  // ---- 404
  r = await leave("tidak-ada-" + t, a);
  j = await r.json();
  ok(r.status === 404 && j.error === "Sesi tidak ditemukan" && j.code === "NOT_FOUND", "sesi tidak ada → 404", JSON.stringify(j));
  ok(noStore(r), "404 Cache-Control private, no-store");

  // ---- 409 belum bergabung
  r = await leave(ev.id, a);
  j = await r.json();
  ok(r.status === 409 && j.error === "Kamu belum bergabung di sesi ini" && j.code === "NOT_JOINED", "belum bergabung → 409 NOT_JOINED", JSON.stringify(j));

  // ---- 400 penyelenggara
  r = await leave(ev.id, host);
  j = await r.json();
  ok(r.status === 400 && j.error === "Penyelenggara tidak bisa keluar dari sesinya sendiri" && j.code === "IS_HOST", "penyelenggara → 400 IS_HOST", JSON.stringify(j));
  ok((await dbCount(ev.id)) === 1, "host tetap terdaftar setelah ditolak");

  // ---- 400 sudah mulai (peserta & bukan peserta), dan sudah selesai
  const started = await mkEvent(host, { date: new Date(t - 10 * 60e3), title: "mulai" });
  await prisma.participation.create({ data: { eventId: started.id, userId: a.id } });
  r = await leave(started.id, a);
  j = await r.json();
  ok(r.status === 400 && j.error === "Sesi sudah dimulai" && j.code === "STARTED", "peserta, sesi sudah mulai → 400 STARTED", JSON.stringify(j));
  ok((await dbCount(started.id)) === 2, "peserta tetap terdaftar di sesi yang sudah mulai");
  r = await leave(started.id, host);
  ok(r.status === 400 && (await r.json()).code === "STARTED", "urutan: sudah mulai dicek sebelum penyelenggara");
  const ended = await mkEvent(host, { date: new Date(t - 5 * 3600e3), dur: 60, title: "selesai" });
  r = await leave(ended.id, a);
  ok(r.status === 400 && (await r.json()).code === "STARTED", "sesi selesai, bukan peserta → 400 STARTED (dicek sebelum belum bergabung)");

  // ---- 200
  ok((await join(ev.id, a)).status === 201, "Andi gabung (2/3)");
  r = await leave(ev.id, a);
  j = await r.json();
  ok(r.status === 200 && j.ok === true && j.participantCount === 1 && Object.keys(j).sort().join() === "ok,participantCount", "keluar → 200 {ok:true, participantCount:1}", JSON.stringify(j));
  ok(noStore(r), "200 Cache-Control private, no-store", r.headers.get("cache-control"));
  ok(!secret(j, a), "respons tanpa email/password/token");
  ok((await dbCount(ev.id)) === 1 && !(await prisma.participation.findFirst({ where: { eventId: ev.id, userId: a.id } })), "baris Participation dihapus dari DB");
  let d = await (await get(ev.id, a)).json();
  ok(d.alreadyJoined === false && d.participantCount === 1 && !d.participants.some((p) => p.id === a.id), "GET detail: alreadyJoined false, nama hilang, count 1");
  r = await fetch(B + "/api/users/me/participations", { headers: H(a) });
  const hist = await r.json();
  ok(r.status === 200 && !hist.joined.some((e) => e.id === ev.id), "riwayat: sesi hilang dari joined");
  r = await leave(ev.id, a);
  ok(r.status === 409 && (await r.json()).code === "NOT_JOINED", "keluar dua kali → 409");

  // ---- gabung lagi
  r = await join(ev.id, a);
  j = await r.json();
  ok(r.status === 201 && j.participantCount === 2, "gabung lagi setelah keluar → 201 (2/3)", JSON.stringify(j));
  d = await (await get(ev.id, a)).json();
  ok(d.alreadyJoined === true, "GET detail: alreadyJoined true lagi");
  for (let i = 0; i < 3; i++) { await leave(ev.id, a); await join(ev.id, a); }
  ok((await dbCount(ev.id)) === 2, "keluar/gabung bolak-balik 3x: tetap 1 baris untuk Andi");
  // penuh → keluar → orang lain bisa ambil slot
  const b = await user("b", "Budi");
  const c = await user("c", "Cici");
  ok((await join(ev.id, b)).status === 201, "Budi gabung → penuh 3/3");
  ok((await join(ev.id, c)).status === 409, "Cici ditolak saat penuh");
  ok((await leave(ev.id, a)).status === 200, "Andi keluar dari sesi penuh");
  ok((await join(ev.id, c)).status === 201, "Cici dapat slot yang dilepas");
  r = await join(ev.id, a);
  ok(r.status === 409 && (await r.json()).code === "FULL", "Andi gabung lagi saat penuh → 409 FULL");

  // ---- Paralel 1: user sama klik keluar 5x bersamaan
  const p1 = await mkEvent(host, { max: 5, title: "dobel-keluar" });
  await join(p1.id, a);
  let res = await Promise.all(Array.from({ length: 5 }, () => leave(p1.id, a)));
  let sts = res.map((x) => x.status);
  ok(sts.filter((s) => s === 200).length === 1 && sts.filter((s) => s === 409).length === 4 && (await dbCount(p1.id)) === 1,
    "user sama keluar 5x bersamaan: tepat satu 200, sisanya 409, count 1", sts.join(","));

  // ---- Paralel 2: sesi penuh, 1 peserta keluar + 3 user lain gabung bersamaan (5 putaran)
  const rounds = [];
  let okRounds = 0;
  for (let i = 0; i < 5; i++) {
    const e = await mkEvent(host, { max: 3, title: "tukar" + i });
    const [x, y, z1, z2, z3] = await Promise.all(["x", "y", "z1", "z2", "z3"].map((k) => user(`p${i}${k}`)));
    await join(e.id, x);
    await join(e.id, y);
    const out = await Promise.all([leave(e.id, x), join(e.id, z1), join(e.id, z2), join(e.id, z3)]);
    const s = out.map((o) => o.status);
    const n = await dbCount(e.id);
    const nJoin = s.slice(1).filter((v) => v === 201).length;
    const allowed = s.every((v) => [200, 201, 409, 503].includes(v));
    // keluar selalu berhasil; paling banyak 1 yang gabung (slot dari yang keluar); count = 2 + nJoin ≤ 3
    const good = allowed && s[0] === 200 && nJoin <= 1 && n === 2 + nJoin && n <= 3;
    if (good) okRounds++;
    rounds.push(`${s.join("/")} db=${n}`);
  }
  ok(okRounds === 5, "penuh: 1 keluar + 3 gabung bersamaan → kuota tidak jebol (5 putaran)", rounds.join(" | "));

  // ---- Paralel 3: churn — 4 peserta bolak-balik keluar/gabung + 4 user baru gabung, max 5
  const p3 = await mkEvent(host, { max: 5, title: "churn" });
  const olds = await Promise.all([0, 1, 2, 3].map((k) => user(`co${k}`)));
  for (const u of olds) await join(p3.id, u);
  const news = await Promise.all([0, 1, 2, 3].map((k) => user(`cn${k}`)));
  const reqs = [];
  for (const u of olds) reqs.push(leave(p3.id, u).then(() => join(p3.id, u)).then(() => leave(p3.id, u)));
  for (const u of news) reqs.push(join(p3.id, u));
  const counts = [];
  let minSeen = Infinity, maxSeen = 0;
  const watcher = (async () => {
    for (let k = 0; k < 30; k++) {
      const n = await dbCount(p3.id);
      minSeen = Math.min(minSeen, n);
      maxSeen = Math.max(maxSeen, n);
      await new Promise((rr) => setTimeout(rr, 15));
    }
  })();
  const all = await Promise.all(reqs);
  await watcher;
  const final = await dbCount(p3.id);
  const d3 = await (await get(p3.id)).json();
  counts.push(`final=${final} min=${minSeen} max=${maxSeen} api=${d3.participantCount}`);
  ok(final <= 5 && maxSeen <= 5 && minSeen >= 1 && d3.participantCount === final && all.every((x) => [200, 201, 409, 503].includes(x.status)),
    "churn 12 request bersamaan: count selalu 1..5, tidak negatif, API = DB", counts.join(" ") + " st=" + all.map((x) => x.status).join(","));
  const hostRow = await prisma.participation.findFirst({ where: { eventId: p3.id, userId: host.id } });
  ok(!!hostRow, "penyelenggara tetap terdaftar setelah churn");
} catch (err) {
  fail++;
  console.log("FAIL error tak terduga:", err);
} finally {
  await prisma.participation.deleteMany({ where: { eventId: { in: created } } });
  await prisma.event.deleteMany({ where: { id: { in: created } } });
  const users = await prisma.user.findMany({ where: { email: { in: emails } }, select: { id: true } });
  const ids = users.map((u) => u.id);
  await prisma.participation.deleteMany({ where: { userId: { in: ids } } });
  await prisma.account.deleteMany({ where: { userId: { in: ids } } }).catch(() => {});
  await prisma.session.deleteMany({ where: { userId: { in: ids } } }).catch(() => {});
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
  console.log(`\n${pass} lulus, ${fail} gagal`);
  await prisma.$disconnect();
  process.exit(fail ? 1 : 0);
}
