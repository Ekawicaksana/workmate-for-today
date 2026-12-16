// Uji Sprint 2 Task 1 (keamanan akun & API).
// Pakai (server sudah jalan, mis. `npx next start -p 3417`):
//   BASE_URL=http://localhost:3417 DATABASE_URL=file:./dev.db SERVER_LOG=server.log node scripts/test-security.mjs
// Skrip membuat user/sesi uji sendiri (email t9...@contoh.com) dan menghapusnya di akhir.
import { createHash } from "crypto";
import { readFileSync, existsSync } from "fs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const B = process.env.BASE_URL || "http://localhost:3000";
let pass = 0, fail = 0;
const ok = (c, m, extra = "") => { c ? pass++ : fail++; console.log(`${c ? "PASS" : "FAIL"} ${m}${extra ? "  " + extra : ""}`); };
const t = Date.now();
const sha = (s) => createHash("sha256").update(s).digest("hex");
const raw = () => [...crypto.getRandomValues(new Uint8Array(32))].map((b) => b.toString(16).padStart(2, "0")).join("");
const post = (path, body, headers = {}) => fetch(B + path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: typeof body === "string" ? body : JSON.stringify(body) });
const emails = [];
const mail = (tag) => { const e = `t9${tag}${t}@contoh.com`; emails.push(e); return e; };

async function login(email, password) {
  const jar = {};
  const save = (r) => (r.headers.getSetCookie?.() || []).forEach((c) => { const [kv] = c.split(";"); const i = kv.indexOf("="); jar[kv.slice(0, i)] = kv.slice(i + 1); });
  const ck = () => Object.entries(jar).map(([k, v]) => `${k}=${v}`).join("; ");
  let r = await fetch(B + "/api/auth/csrf"); save(r);
  const { csrfToken } = await r.json();
  r = await fetch(B + "/api/auth/callback/credentials", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded", cookie: ck() }, body: new URLSearchParams({ csrfToken, email, password, json: "true" }) });
  save(r);
  const cookie = ck();
  const s = await (await fetch(B + "/api/auth/session", { headers: { cookie } })).json();
  return s?.user?.id ? { cookie, id: s.user.id } : null;
}
async function register(tag, password = "rahasia123") {
  const email = mail(tag);
  const r = await post("/api/register", { email, password, name: "Uji " + tag });
  return { email, password, status: r.status };
}

const created = [];
try {
  // ---------- 1. forgot-password seragam + token di-hash
  const u = await register("reset");
  const r1 = await post("/api/forgot-password", { email: u.email });
  const r2 = await post("/api/forgot-password", { email: `tidakada${t}@contoh.com` });
  const b1 = await r1.text(), b2 = await r2.text();
  ok(r1.status === 200 && r2.status === r1.status && b1 === b2, "forgot: status + body identik (terdaftar vs tidak)", b1);
  const r3 = await post("/api/forgot-password", { email: `  ${u.email.toUpperCase()} ` });
  ok(r3.status === 200 && (await r3.text()) === b1, "forgot: email huruf besar/spasi tetap seragam");
  // Token ditulis setelah respons terkirim (after), tunggu sebentar.
  let row;
  for (let i = 0; i < 40; i++) {
    row = await prisma.user.findUnique({ where: { email: u.email } });
    if (row.resetToken) break;
    await new Promise((res) => setTimeout(res, 50));
  }
  ok(/^[0-9a-f]{64}$/.test(row.resetToken || ""), "DB: resetToken tersimpan (64 hex SHA-256)");
  const ttl = row.resetExpires.getTime() - Date.now();
  ok(ttl > 55 * 60e3 && ttl <= 60 * 60e3, "DB: masa berlaku ±1 jam", `${Math.round(ttl / 60e3)} menit`);
  ok(!b1.includes(row.resetToken), "respons tidak berisi token");
  let r = await post("/api/reset-password", { token: row.resetToken, newPassword: "passwordbaru1" });
  ok(r.status === 400, "hash dari DB dipakai sebagai token → ditolak (DB bocor ≠ bisa reset)");
  r = await post("/api/forgot-password", "bukan json");
  ok(r.status === 400 && typeof (await r.json()).error === "string", "forgot: body bukan JSON → 400 {error}");
  const logPath = process.env.SERVER_LOG;
  if (logPath && existsSync(logPath)) {
    const log = readFileSync(logPath, "utf8");
    ok(!/reset-password\?token=|Reset password link/i.test(log) && !log.includes(row.resetToken), "log server tidak berisi link/token reset");
  } else ok(false, "log server tidak berisi link/token reset", "SERVER_LOG tidak diset");

  // ---------- 2. reset-password: hash, kedaluwarsa, sekali pakai, min 8
  const tok = raw();
  await prisma.user.update({ where: { email: u.email }, data: { resetToken: sha(tok), resetExpires: new Date(Date.now() + 3600e3) } });
  r = await post("/api/reset-password", { token: tok, newPassword: "pendek7" });
  let j = await r.json();
  ok(r.status === 400 && j.error === "Password minimal 8 karakter", "reset: password 7 karakter → 400 {error}", JSON.stringify(j));
  r = await post("/api/reset-password", { token: tok });
  ok(r.status === 400 && (await r.json()).error === "Password minimal 8 karakter", "reset: password kosong → 400 {error}");
  r = await post("/api/reset-password", "{rusak");
  ok(r.status === 400 && typeof (await r.json()).error === "string", "reset: body bukan JSON → 400 {error}");
  r = await post("/api/reset-password", { token: "abc", newPassword: "passwordbaru1" });
  ok(r.status === 400 && typeof (await r.json()).error === "string", "reset: token format salah → 400 {error}");
  // 5 request bersamaan dengan token sama → tepat satu berhasil
  const results = await Promise.all([1, 2, 3, 4, 5].map((i) => post("/api/reset-password", { token: tok, newPassword: "passwordbaru" + i })));
  const st = results.map((x) => x.status);
  ok(st.filter((s) => s === 200).length === 1 && st.filter((s) => s === 400).length === 4, "reset: 5 request bersamaan token sama → tepat 1× 200", st.join(","));
  const okBody = await results.find((x) => x.status === 200).json();
  ok(okBody.message === "Password berhasil direset", "reset: sukses → 200 {message}");
  row = await prisma.user.findUnique({ where: { email: u.email } });
  ok(row.resetToken === null && row.resetExpires === null, "DB: token dihapus setelah dipakai");
  r = await post("/api/reset-password", { token: tok, newPassword: "passwordlagi1" });
  ok(r.status === 400, "reset: token yang sudah dipakai → 400");
  const winner = st.indexOf(200) + 1;
  ok(!!(await login(u.email, "passwordbaru" + winner)) && !(await login(u.email, u.password)), "login pakai password baru bisa, password lama tidak");
  // kedaluwarsa
  const tokOld = raw();
  await prisma.user.update({ where: { email: u.email }, data: { resetToken: sha(tokOld), resetExpires: new Date(Date.now() - 60e3) } });
  r = await post("/api/reset-password", { token: tokOld, newPassword: "passwordbaru9" });
  ok(r.status === 400 && /kedaluwarsa/.test((await r.json()).error), "reset: token kedaluwarsa → 400 {error}");
  // token mentah lama (plaintext di DB, format lama) tidak berlaku lagi
  const tokPlain = raw();
  await prisma.user.update({ where: { email: u.email }, data: { resetToken: tokPlain, resetExpires: new Date(Date.now() + 3600e3) } });
  r = await post("/api/reset-password", { token: tokPlain, newPassword: "passwordbaru9" });
  ok(r.status === 400, "reset: token plaintext gaya lama di DB → ditolak");

  // ---------- 3. B-5 register bersamaan
  for (let round = 1; round <= 3; round++) {
    const email = mail("race" + round);
    const rs = await Promise.all([1, 2, 3, 4, 5].map(() => post("/api/register", { email, password: "rahasia123", name: "Race" })));
    const s = rs.map((x) => x.status);
    const bodies = await Promise.all(rs.map((x) => x.json()));
    const losers = bodies.filter((_, i) => s[i] === 400);
    ok(s.filter((x) => x === 201).length === 1 && losers.length === 4 && losers.every((b) => b.error === "Email sudah terdaftar") && !s.includes(500), `register 5× bersamaan email sama (putaran ${round}) → 1× 201, 4× 400`, s.join(","));
  }
  r = await post("/api/register", { email: mail("pw"), password: "1234567" });
  ok(r.status === 400 && (await r.json()).error === "Password minimal 8 karakter", "register: password 7 karakter → 400 (aturan sama dengan reset)");

  // ---------- 4. Cache-Control private, no-store
  const host = await register("host");
  const H = await login(host.email, host.password);
  const ev = await prisma.event.create({ data: { title: `T9-${t}`, date: new Date(t + 86400e3), durationMinutes: 120, locationName: "Kopi Uji", locationAddress: "Jl. Uji", latitude: -6.2, longitude: 106.8, maxParticipants: 4, desiredBackground: "Dev", createdById: H.id } });
  created.push(ev.id);
  await prisma.participation.create({ data: { eventId: ev.id, userId: H.id } });
  const cc = (x) => x.headers.get("cache-control") || "";
  const NS = (x) => /private/.test(cc(x)) && /no-store/.test(cc(x));
  r = await fetch(B + "/api/users/me/participations", { headers: { cookie: H.cookie } });
  ok(r.status === 200 && NS(r), "Cache-Control di /api/users/me/participations (login)", cc(r));
  r = await fetch(B + "/api/users/me/participations");
  ok(r.status === 401 && NS(r), "Cache-Control juga di respons 401", cc(r));
  r = await fetch(B + `/api/events/${ev.id}`, { headers: { cookie: H.cookie } });
  ok(r.status === 200 && NS(r) && (await r.json()).isHost === true, "Cache-Control di GET /api/events/[id] saat login", cc(r));
  r = await post("/api/events/nearby", { latitude: -6.2, longitude: 106.8 }, { cookie: H.cookie });
  ok(r.status === 200 && NS(r), "Cache-Control di POST /api/events/nearby", cc(r));
  r = await fetch(B + `/api/events/${ev.id}/join`, { method: "POST", headers: { cookie: H.cookie } });
  ok(r.status === 409 && NS(r), "Cache-Control di POST /api/events/[id]/join", cc(r));

  // ---------- 5. user dihapus → token tidak berlaku
  const gone = await register("gone");
  const G = await login(gone.email, gone.password);
  r = await fetch(B + "/api/users/me/participations", { headers: { cookie: G.cookie } });
  ok(r.status === 200, "sebelum dihapus: endpoint wajib-login 200");
  await prisma.user.delete({ where: { id: G.id } });
  r = await fetch(B + "/api/users/me/participations", { headers: { cookie: G.cookie } });
  ok(r.status === 401, "user dihapus: /api/users/me/participations → 401");
  r = await post("/api/events", { title: "x" }, { cookie: G.cookie });
  ok(r.status === 401, "user dihapus: POST /api/events → 401");
  r = await fetch(B + `/api/events/${ev.id}/join`, { method: "POST", headers: { cookie: G.cookie } });
  ok(r.status === 401, "user dihapus: POST join → 401");
  r = await fetch(B + `/api/events/${ev.id}`, { headers: { cookie: G.cookie } });
  j = await r.json();
  ok(r.status === 200 && j.isHost === false && j.alreadyJoined === false, "user dihapus: GET detail diperlakukan anonim");

  // ---------- 6. login Google tetap terdaftar sebagai provider
  r = await fetch(B + "/api/auth/providers");
  j = await r.json();
  ok(r.status === 200 && !!j.google && !!j.credentials, "provider google + credentials masih ada");
  r = await fetch(B + "/api/auth/csrf");
  const gcsrf = (await r.json()).csrfToken;
  const gck = (r.headers.getSetCookie?.() || []).map((c) => c.split(";")[0]).join("; ");
  r = await fetch(B + "/api/auth/signin/google", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded", cookie: gck }, body: new URLSearchParams({ csrfToken: gcsrf, callbackUrl: "/dashboard" }) });
  ok(r.status === 302 && (r.headers.get("location") || "").startsWith("https://accounts.google.com/"), "POST signin/google → 302 ke Google");

  // ---------- 7. B18-2: /api/auth/session private, no-store; NextAuth tetap jalan
  const S = await login(host.email, host.password);
  r = await fetch(B + "/api/auth/session", { headers: { cookie: S.cookie } });
  j = await r.json();
  ok(r.status === 200 && j?.user?.id === S.id && NS(r), "session login: data user + Cache-Control", cc(r));
  r = await fetch(B + "/api/auth/session");
  ok(r.status === 200 && NS(r), "session anonim juga Cache-Control", cc(r));
  r = await fetch(B + "/api/auth/csrf", { headers: { cookie: S.cookie } });
  const csrf2 = (await r.json()).csrfToken;
  const ck2 = S.cookie + "; " + (r.headers.getSetCookie?.() || []).map((c) => c.split(";")[0]).join("; ");
  r = await fetch(B + "/api/auth/signout", { method: "POST", redirect: "manual", headers: { "Content-Type": "application/x-www-form-urlencoded", cookie: ck2 }, body: new URLSearchParams({ csrfToken: csrf2, json: "true" }) });
  const cleared = (r.headers.getSetCookie?.() || []).some((c) => /session-token=;/.test(c) || (/session-token=/.test(c) && /Max-Age=0|Expires=Thu, 01 Jan 1970/i.test(c)));
  ok([200, 302].includes(r.status) && cleared, "signOut: cookie session dihapus", String(r.status));

  // ---------- 8. B18-1: waktu respons forgot sama untuk email terdaftar / tidak
  const N = 80;
  const time = async (email) => { const s0 = performance.now(); const x = await post("/api/forgot-password", { email }); await x.text(); return performance.now() - s0; };
  for (let i = 0; i < 10; i++) { await time(u.email); await time(`warm${i}${t}@contoh.com`); }
  const reg = [], unreg = [];
  for (let i = 0; i < N; i++) { reg.push(await time(u.email)); unreg.push(await time(`acak${i}${t}@contoh.com`)); }
  const med = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)];
  const mr = med(reg), mu = med(unreg);
  ok(Math.abs(mr - mu) < 2 && Math.max(mr, mu) / Math.min(mr, mu) < 1.5, `waktu forgot setara (median ${N} sampel)`, `terdaftar ${mr.toFixed(1)} ms vs tidak ${mu.toFixed(1)} ms`);
} catch (e) {
  fail++; console.log("ERROR", e);
} finally {
  await prisma.participation.deleteMany({ where: { eventId: { in: created } } });
  await prisma.event.deleteMany({ where: { id: { in: created } } });
  await prisma.user.deleteMany({ where: { email: { in: emails } } });
  await prisma.$disconnect();
  console.log(`\n${pass} lulus, ${fail} gagal`);
}
