"use client";
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import BadgeSesi, { badgePeran, badgeWaktu } from "@/components/sesi/BadgeSesi";
import WaktuSesi from "@/components/sesi/WaktuSesi";
import { formatDurasi } from "@/components/sesi/waktu";
import AlertUlang, { CatatanCobaLagi } from "@/components/sesi/AlertUlang";

// Kelas bersama halaman ini.
const PRIMARY_BTN =
  "btn w-full justify-center items-center gap-2 min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed aria-disabled:bg-slate-300 aria-disabled:text-slate-600 aria-disabled:cursor-not-allowed";
const SECONDARY_BTN =
  "btn justify-center bg-white text-sky-700 border border-sky-500 min-h-11 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2";
const BACK_LINK =
  "inline-flex items-center gap-1 min-h-11 text-sm font-medium text-sky-700 hover:underline rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
const ERROR_BOX = "rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800 focus:outline-none";
const INFO_BOX = "rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-800 focus:outline-none";
const SUCCESS_BOX =
  "rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 focus:outline-none";
const HELP = "text-xs text-slate-500";
const RING = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2";
// Sprint 2 Task 4: tombol keluar dan konfirmasi (spek s2-task-4-keluar-sesi §7).
const LEAVE_BTN = `inline-flex w-full min-h-11 items-center justify-center rounded-xl border border-red-300 bg-white px-4 text-sm font-semibold text-red-700 hover:bg-red-50 ${RING}`;
const CANCEL_BTN = `inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400 ${RING} sm:w-auto`;
const CONFIRM_LEAVE_BTN = `inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white hover:bg-red-700 aria-disabled:cursor-not-allowed aria-disabled:bg-slate-300 aria-disabled:text-slate-600 ${RING} sm:w-auto`;

const MSG = {
  loadFailed: "Detail sesi gagal dimuat. Periksa koneksi lalu coba lagi.",
  joinFailed: "Gagal bergabung. Periksa koneksi lalu coba lagi.",
  leaveFailed: "Gagal keluar dari sesi. Periksa koneksi lalu coba lagi.",
  notJoined: "Kamu sudah tidak terdaftar di sesi ini.",
  isHost: "Penyelenggara tidak bisa keluar dari sesinya sendiri.",
  alreadyJoined: "Kamu sudah bergabung di sesi ini.",
  noName: "Pengguna Workmate",
};

function initials(name) {
  if (!name || !name.trim()) return "?";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
}

// ---------- aturan tombol aksi (§4, yang pertama cocok) ----------
function pickAction(ev, authStatus) {
  if (authStatus === "loading") return "A0";
  if (ev.isHost) return "A1";
  if (ev.alreadyJoined) return "A2";
  if (ev.hasEnded) return "A3";
  if (new Date(ev.date) <= new Date()) return "A4";
  if (ev.isFull) return "A5";
  if (authStatus !== "authenticated") return "A6";
  return "A7";
}

// ---------- komponen kecil ----------
function Avatar({ name, image }) {
  const [broken, setBroken] = useState(false);
  if (image && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={image}
        alt=""
        width={40}
        height={40}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setBroken(true)}
        className="size-10 shrink-0 rounded-full object-cover bg-slate-100"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-sky-800"
    >
      {initials(name)}
    </span>
  );
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
    />
  );
}

function Skeleton() {
  const bar = "h-4 rounded bg-slate-200";
  return (
    <div aria-busy="true" className="mx-auto w-full max-w-4xl">
      <span className="sr-only">Memuat detail sesi…</span>
      <div aria-hidden="true" className="flex flex-col gap-4 animate-pulse motion-reduce:animate-none">
        <div className={`${bar} w-40`} />
        <div className="h-8 w-3/4 rounded bg-slate-200" />
        <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_300px]">
          <div className="card flex flex-col gap-3">
            <div className={`${bar} w-2/3`} />
            <div className={`${bar} w-1/2`} />
            <div className={`${bar} w-3/4`} />
          </div>
          <div className="card flex flex-col gap-3">
            <div className={`${bar} w-1/2`} />
            <div className="h-11 rounded-xl bg-slate-200" />
          </div>
        </div>
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-slate-200" />
              <div className={`${bar} w-40`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------- halaman ----------
function EventDetail() {
  const { id } = useParams();
  const router = useRouter();
  const searchParams = useSearchParams();
  const { status: authStatus } = useSession();
  const loggedIn = authStatus === "authenticated";

  const [status, setStatus] = useState("loading"); // loading | notfound | error | ready
  const [event, setEvent] = useState(null);
  const [joining, setJoining] = useState(false);
  // { kind: success|error|info, text, login?, focus?, key }
  const [joinMsg, setJoinMsg] = useState(null);
  const [showBanner, setShowBanner] = useState(false);
  const [copyState, setCopyState] = useState("idle"); // idle | copied | failed
  // D8: jam "Coba lagi" terakhir untuk S3 dan untuk percobaan gabung ke-2 dst.
  const [jamCobaMuat, setJamCobaMuat] = useState(null);
  const joinCount = useRef(0);
  // Keluar dari sesi: K1 konfirmasi, K2 sedang keluar.
  const [confirming, setConfirming] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const leaveCount = useRef(0);
  const leaveBtnRef = useRef(null);
  const confirmQRef = useRef(null);
  const focusLeaveBtn = useRef(false);

  const h1Ref = useRef(null);
  const msgRef = useRef(null);
  const joiningRef = useRef(false);
  const focusH1Next = useRef(false);
  const dibuatRef = useRef(searchParams.get("dibuat") === "1");
  const bannerChecked = useRef(false);
  const copyTimer = useRef(null);
  const msgKey = useRef(0);

  // Ambil detail. silent=true: tanpa skeleton, gagal → data lama tetap (S4b).
  const load = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setStatus("loading");
      try {
        const res = await fetch(`/api/events/${encodeURIComponent(id)}`, { cache: "no-store" });
        if (res.status === 404) {
          // Baca body supaya request no-store tidak tertahan "pending" (I18-2).
          await res.json().catch(() => null);
          setEvent(null);
          setStatus("notfound");
          return null;
        }
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setEvent(data);
        setStatus("ready");
        return data;
      } catch {
        if (!silent) setStatus("error");
        return null;
      }
    },
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  // Fokus ke h1: S2, setelah Coba lagi berhasil, atau setelah banner ditutup.
  useEffect(() => {
    if (status === "notfound") h1Ref.current?.focus();
    if (status === "ready" && focusH1Next.current) {
      focusH1Next.current = false;
      h1Ref.current?.focus();
    }
  }, [status]);

  // Banner ?dibuat=1: hanya host, sekali, lalu param dihapus dari URL.
  useEffect(() => {
    if (status !== "ready" || !event || bannerChecked.current || !dibuatRef.current) return;
    bannerChecked.current = true;
    if (event.isHost) {
      setShowBanner(true);
      router.replace(`/events/${id}`, { scroll: false });
    }
  }, [status, event, id, router]);

  // Pesan join yang minta fokus (sukses, atau tombol hilang setelah ambil ulang).
  useEffect(() => {
    if (joinMsg?.focus) msgRef.current?.focus();
  }, [joinMsg]);

  // K1 muncul → fokus ke teks pertanyaan; Batal/Esc → fokus kembali ke tombol "Keluar dari sesi".
  useEffect(() => {
    if (confirming) confirmQRef.current?.focus();
    else if (focusLeaveBtn.current) {
      focusLeaveBtn.current = false;
      leaveBtnRef.current?.focus();
    }
  }, [confirming]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);
  // Judul tab diatur generateMetadata di layout.js (server).

  const retry = async () => {
    setJamCobaMuat(new Date());
    focusH1Next.current = true;
    const data = await load();
    if (!data) focusH1Next.current = false;
  };

  const closeBanner = () => {
    setShowBanner(false);
    h1Ref.current?.focus();
  };

  const copyLink = async () => {
    clearTimeout(copyTimer.current);
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(`${window.location.origin}/events/${id}`);
      setCopyState("copied");
      copyTimer.current = setTimeout(() => setCopyState("idle"), 3000);
    } catch {
      setCopyState("failed");
    }
  };

  // Satu slot pesan untuk gabung dan keluar; pesan baru mengganti yang lama.
  const showMsg = (msg, percobaan = joinCount.current) => {
    msgKey.current += 1;
    setJoinMsg({ ...msg, key: msgKey.current, jam: percobaan > 1 ? new Date() : null });
  };

  const openConfirm = () => {
    leaveCount.current = 0;
    setJoinMsg(null);
    setConfirming(true);
  };

  const cancelConfirm = () => {
    if (leavingRef.current) return;
    focusLeaveBtn.current = true;
    setJoinMsg(null);
    setConfirming(false);
  };

  const leave = async () => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    leaveCount.current += 1;
    const percobaan = leaveCount.current;
    setLeaving(true);
    try {
      let res;
      try {
        res = await fetch(`/api/events/${encodeURIComponent(id)}/join`, { method: "DELETE" });
      } catch {
        showMsg({ kind: "error", text: MSG.leaveFailed }, percobaan);
        return;
      }
      const body = await res.json().catch(() => ({}));

      if (res.ok) {
        await load({ silent: true });
        setConfirming(false);
        showMsg({ kind: "left", focus: true, atas: true });
        router.refresh();
        return;
      }
      if (res.status === 401) {
        showMsg({ kind: "error", text: body.error || "Silakan masuk dulu", login: true }, percobaan);
        return;
      }
      if (res.status === 404) {
        setConfirming(false);
        setEvent(null);
        setStatus("notfound");
        return;
      }
      if (res.status === 400 || res.status === 409) {
        // Ambil ulang dulu supaya kartu aksi sesuai keadaan terbaru (A1/A2 tanpa tombol/A7).
        await load({ silent: true });
        setConfirming(false);
        if (res.status === 409 || body.code === "NOT_JOINED") {
          showMsg({ kind: "info", text: MSG.notJoined, focus: true, atas: true });
        } else {
          // Konfirmasi hilang, jadi fokus dipindah ke pesan (fokus tidak boleh hilang).
          const text = body.code === "IS_HOST" ? MSG.isHost : body.error || "Sesi sudah dimulai";
          showMsg({ kind: "error", text, focus: true });
        }
        return;
      }
      if (res.status === 503 && body.code === "BUSY") {
        showMsg({ kind: "error", text: body.error || MSG.leaveFailed }, percobaan);
        return;
      }
      showMsg({ kind: "error", text: MSG.leaveFailed }, percobaan);
    } finally {
      leavingRef.current = false;
      setLeaving(false);
    }
  };

  const join = async () => {
    if (joiningRef.current) return;
    joiningRef.current = true;
    joinCount.current += 1;
    setJoining(true);
    setJoinMsg(null);
    try {
      let res;
      try {
        res = await fetch(`/api/events/${encodeURIComponent(id)}/join`, { method: "POST" });
      } catch {
        showMsg({ kind: "error", text: MSG.joinFailed });
        return;
      }
      const body = await res.json().catch(() => ({}));

      if (res.status === 201) {
        showMsg({
          kind: "success",
          text: "Kamu berhasil bergabung! Namamu sudah masuk daftar peserta.",
          focus: true,
        });
        await load({ silent: true });
        return;
      }
      if (res.status === 401) {
        showMsg({ kind: "error", text: body.error || "Silakan masuk dulu", login: true });
        return;
      }
      if (res.status === 404) {
        setEvent(null);
        setStatus("notfound");
        return;
      }
      if (res.status === 400 || res.status === 409) {
        // Ambil ulang dulu, baru tampilkan pesan, supaya tahu tombol masih ada atau tidak.
        const fresh = await load({ silent: true });
        const buttonGone = !!fresh && pickAction(fresh, authStatus) !== "A7";
        const isAlready = body.code === "ALREADY_JOINED" || (!!fresh && fresh.alreadyJoined);
        showMsg(
          isAlready
            ? { kind: "info", text: MSG.alreadyJoined, focus: buttonGone }
            : { kind: "error", text: body.error || "Gagal bergabung.", focus: buttonGone }
        );
        return;
      }
      if (res.status === 503 && body.code === "BUSY") {
        showMsg({ kind: "error", text: body.error || MSG.joinFailed });
        return;
      }
      showMsg({ kind: "error", text: MSG.joinFailed });
    } finally {
      joiningRef.current = false;
      setJoining(false);
    }
  };

  const backHref = loggedIn ? "/dashboard" : "/";
  const backText = loggedIn ? "Kembali ke sesi terdekat" : "Lihat semua sesi";
  const loginHref = `/login?callbackUrl=${encodeURIComponent(`/events/${id}`)}`;

  // ---------- S1 ----------
  if (status === "loading") return <Skeleton />;

  // ---------- S2 ----------
  if (status === "notfound") {
    return (
      <div className="mx-auto flex w-full max-w-md flex-col items-center gap-3 py-10 text-center">
        <span aria-hidden="true" className="text-4xl">
          🔍
        </span>
        <h1 ref={h1Ref} tabIndex={-1} className="text-2xl font-bold text-slate-900 focus:outline-none">
          Sesi tidak ditemukan
        </h1>
        <p className="text-sm text-slate-600">Sesi ini mungkin sudah dihapus atau link-nya salah.</p>
        {authStatus === "loading" ? (
          <div aria-hidden="true" className="h-11 w-full rounded-xl bg-slate-200 animate-pulse motion-reduce:animate-none" />
        ) : (
          <Link href={backHref} className={PRIMARY_BTN}>
            {backText}
          </Link>
        )}
      </div>
    );
  }

  // ---------- S3 ----------
  if (status === "error" || !event) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <AlertUlang tampil kunci={jamCobaMuat?.getTime() ?? 0} className={`${ERROR_BOX} flex flex-col items-start gap-3`}>
          <div>
            <p>{MSG.loadFailed}</p>
            <CatatanCobaLagi jam={jamCobaMuat} />
          </div>
          <button type="button" onClick={retry} className={SECONDARY_BTN}>
            Coba lagi
          </button>
        </AlertUlang>
      </div>
    );
  }

  // ---------- S4 ----------
  const ev = event;
  const action = pickAction(ev, authStatus);
  const sisa = Math.max(0, ev.maxParticipants - ev.participantCount);
  const pct = Math.min(100, Math.round((ev.participantCount / ev.maxParticipants) * 100));
  const hostName = ev.createdBy?.name || MSG.noName;
  const mapsHref = `https://www.google.com/maps/search/?api=1&query=${ev.latitude},${ev.longitude}`;

  const host = ev.participants.find((p) => p.id === ev.createdBy?.id);
  const others = ev.participants.filter((p) => p.id !== ev.createdBy?.id);
  const peopleList = host ? [{ ...host, isHost: true }, ...others] : others;

  const jenisWaktu = badgeWaktu(ev);
  const jenisPeran = badgePeran(ev);
  const timeBadge = jenisWaktu ? <BadgeSesi jenis={jenisWaktu} /> : null;
  const roleBadge = jenisPeran ? <BadgeSesi jenis={jenisPeran} /> : null;

  const successShown = joinMsg?.kind === "success";
  // D2: keluar hanya sebelum sesi dimulai. D6: penyelenggara dapat A1, jadi tidak sampai sini.
  const bisaKeluar = action === "A2" && !ev.isHost && new Date(ev.date) > new Date();

  const actionBlock = (() => {
    switch (action) {
      case "A0":
        return <div aria-hidden="true" className="h-11 rounded-xl bg-slate-200 animate-pulse motion-reduce:animate-none" />;
      case "A1":
        return (
          <>
            <p className="flex items-center gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-800">
              <span aria-hidden="true">✓</span> Kamu penyelenggara sesi ini
            </p>
            <p className={HELP}>Bagikan link halaman ini supaya orang lain bisa bergabung.</p>
          </>
        );
      case "A2": {
        if (bisaKeluar && confirming) {
          // K1/K2: konfirmasi dua langkah inline (D1).
          return (
            <div
              role="group"
              aria-labelledby="konfirmasi-keluar"
              onKeyDown={(e) => {
                if (e.key === "Escape") {
                  e.preventDefault();
                  cancelConfirm();
                }
              }}
              className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50/50 p-4"
              data-leave="konfirmasi"
            >
              <div>
                <p
                  id="konfirmasi-keluar"
                  ref={confirmQRef}
                  tabIndex={-1}
                  className="text-sm font-semibold text-slate-900 focus:outline-none"
                >
                  Yakin keluar dari sesi ini?
                </p>
                <p className="mt-1 text-sm text-slate-700">
                  Slotmu akan dilepas dan bisa langsung diambil orang lain.
                  {ev.isFull && " Kalau berubah pikiran, belum tentu masih ada slot."}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                <button type="button" onClick={cancelConfirm} disabled={leaving} className={CANCEL_BTN}>
                  Batal
                </button>
                <button
                  type="button"
                  onClick={leave}
                  aria-disabled={leaving ? "true" : undefined}
                  className={CONFIRM_LEAVE_BTN}
                >
                  {leaving ? (
                    <>
                      <Spinner /> Keluar…
                    </>
                  ) : (
                    "Ya, keluar"
                  )}
                </button>
              </div>
            </div>
          );
        }
        return (
          <>
            <p className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
              Kamu sudah bergabung ✓
            </p>
            {bisaKeluar ? (
              <>
                <button type="button" ref={leaveBtnRef} onClick={openConfirm} className={LEAVE_BTN}>
                  Keluar dari sesi
                </button>
                <p className={HELP}>Berhalangan? Kamu bisa keluar sebelum sesi dimulai.</p>
              </>
            ) : (
              !ev.hasEnded && !successShown && <p className={HELP}>Sampai ketemu di {ev.locationName}!</p>
            )}
          </>
        );
      }
      case "A3":
        return (
          <button type="button" disabled className={PRIMARY_BTN}>
            Sesi sudah selesai
          </button>
        );
      case "A4":
        return (
          <>
            <button type="button" disabled className={PRIMARY_BTN}>
              Sesi sudah dimulai
            </button>
            <p className={HELP}>Bergabung hanya bisa sebelum sesi dimulai.</p>
          </>
        );
      case "A5":
        return (
          <>
            <button type="button" disabled className={PRIMARY_BTN}>
              Kuota penuh
            </button>
            <p className={HELP}>Semua {ev.maxParticipants} slot sudah terisi.</p>
          </>
        );
      case "A6":
        return (
          <>
            <Link href={loginHref} className={PRIMARY_BTN}>
              Masuk untuk bergabung
            </Link>
            <p className={HELP}>Gratis. Kamu akan kembali ke halaman ini setelah masuk.</p>
          </>
        );
      default:
        return (
          <>
            <button
              type="button"
              onClick={join}
              aria-disabled={joining ? "true" : undefined}
              className={PRIMARY_BTN}
            >
              {joining ? (
                <>
                  <Spinner /> Bergabung…
                </>
              ) : (
                "Gabung Sesi"
              )}
            </button>
            <p className={HELP}>Penyelenggara dan peserta lain akan melihat nama dan fotomu.</p>
          </>
        );
    }
  })();

  const errorIsi = joinMsg?.kind === "error" && (
    <>
      <p>{joinMsg.text}</p>
      <CatatanCobaLagi jam={joinMsg.jam} />
      {joinMsg.login && (
        <Link
          href={loginHref}
          className="mt-2 inline-flex min-h-11 items-center font-semibold text-red-800 underline rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          Masuk lagi
        </Link>
      )}
    </>
  );

  // Satu pesan = satu cara diumumkan: fokus (tanpa role) atau role, tidak dua-duanya.
  const messageBlock = joinMsg && (() => {
    const focusProps = joinMsg.focus ? { ref: msgRef, tabIndex: -1 } : {};
    if (joinMsg.kind === "success") {
      return (
        <div key={joinMsg.key} {...focusProps} className={SUCCESS_BOX} data-join-msg="success">
          <p className="font-semibold">Kamu berhasil bergabung!</p>
          <p>Namamu sudah masuk daftar peserta.</p>
        </div>
      );
    }
    if (joinMsg.kind === "left") {
      // K3: info biru (bukan hijau), menerima fokus.
      return (
        <div key={joinMsg.key} {...focusProps} className={INFO_BOX} data-join-msg="left">
          <p className="font-semibold">Kamu sudah keluar dari sesi ini.</p>
          <p>Slotmu sudah dilepas. Berubah pikiran? Kamu bisa gabung lagi selama masih ada slot.</p>
        </div>
      );
    }
    if (joinMsg.kind === "info") {
      return (
        <div
          key={joinMsg.key}
          {...focusProps}
          role={joinMsg.focus ? undefined : "status"}
          className={INFO_BOX}
          data-join-msg="info"
        >
          {joinMsg.text}
        </div>
      );
    }
    // Error tanpa fokus diumumkan lewat wadah role="alert" yang selalu ada (errorAlert, D8).
    if (!joinMsg.focus) return null;
    return (
      <div key={joinMsg.key} {...focusProps} className={ERROR_BOX} data-join-msg="error">
        {errorIsi}
      </div>
    );
  })();

  const errorAlert = (
    <AlertUlang
      tampil={joinMsg?.kind === "error" && !joinMsg.focus}
      kunci={joinMsg?.key ?? 0}
      className={ERROR_BOX}
      classNameKosong="-mt-3"
    >
      <div data-join-msg="error">{errorIsi}</div>
    </AlertUlang>
  );

  const infoCard = (
    <div className="card flex flex-col gap-3">
      <dl className="flex flex-col gap-3">
        <div className="flex items-start gap-2 text-sm text-slate-700">
          <dt className="sr-only">Waktu</dt>
          <span aria-hidden="true">🗓</span>
          <dd className="min-w-0">
            <WaktuSesi date={ev.date} format="tanggalPanjang" className="block font-semibold text-slate-900" />
            <span>
              <WaktuSesi date={ev.date} durationMinutes={ev.durationMinutes} format="rentangJam" /> ·{" "}
              {formatDurasi(ev.durationMinutes)}
            </span>
          </dd>
        </div>
        <div className="border-t border-slate-200" aria-hidden="true" />
        <div className="flex items-start gap-2 text-sm text-slate-700">
          <dt className="sr-only">Tempat</dt>
          <span aria-hidden="true">📍</span>
          <dd className="min-w-0 break-words">
            <span className="block font-semibold text-slate-900">{ev.locationName}</span>
            {ev.locationAddress && <span className="block text-sm text-slate-500">{ev.locationAddress}</span>}
          </dd>
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-700">
          <dt className="sr-only">Penyelenggara</dt>
          <dd className="flex min-w-0 items-center gap-2">
            <Avatar name={ev.createdBy?.name} image={ev.createdBy?.image} />
            <span className="truncate font-medium text-slate-900">{hostName}</span>
            <span className="shrink-0 text-xs text-slate-500">Penyelenggara</span>
          </dd>
        </div>
      </dl>
      <a
        href={mapsHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex w-full items-center justify-center gap-2 min-h-11 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 md:w-auto md:self-start"
      >
        <span aria-hidden="true">↗</span> Buka di Google Maps
        <span className="sr-only">(buka tab baru)</span>
      </a>
    </div>
  );

  const actionCard = (
    <section aria-label="Gabung sesi" className="card flex flex-col gap-3">
      <dl>
        <dt className="sr-only">Kuota</dt>
        <dd className="text-sm text-slate-700">
          <span aria-hidden="true">👥 </span>
          <span className="font-semibold text-slate-900">
            {ev.participantCount}/{ev.maxParticipants} orang
          </span>
          {" · "}
          {ev.isFull ? "Kuota penuh" : `${sisa} slot tersisa`}
        </dd>
      </dl>
      <div aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full ${ev.isFull ? "bg-slate-400" : "bg-sky-500"}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      {/* K3/K5c: pesan di atas tombol Gabung Sesi; pesan lain di bawah tombol. */}
      {joinMsg?.atas && messageBlock}
      {actionBlock}
      {!joinMsg?.atas && messageBlock}
      {errorAlert}
    </section>
  );

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4">

      <div>
        {authStatus === "loading" ? (
          <div aria-hidden="true" className="h-11" />
        ) : (
          <Link href={backHref} className={BACK_LINK}>
            <span aria-hidden="true">←</span> {backText}
          </Link>
        )}
      </div>

      {showBanner && (
        <div role="status" className="relative rounded-xl border border-emerald-200 bg-emerald-50 p-4 pr-14 text-sm text-emerald-900">
          <p className="font-semibold">
            <span aria-hidden="true">✓ </span>Sesi berhasil dibuat!
          </p>
          <p className="mt-1">Bagikan link halaman ini ke teman kerja di sekitarmu.</p>
          <div className="mt-3 flex flex-col items-start gap-1">
            <button type="button" onClick={copyLink} className={SECONDARY_BTN}>
              <span aria-hidden="true">🔗 </span>
              {copyState === "copied" ? "Link disalin ✓" : "Salin link"}
            </button>
            {copyState === "failed" && <p className="text-xs text-emerald-900">Salin manual dari kolom alamat browser.</p>}
          </div>
          <button
            type="button"
            onClick={closeBanner}
            aria-label="Tutup pesan"
            className="absolute right-1 top-1 inline-flex size-11 items-center justify-center rounded-lg text-emerald-800 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <h1
          ref={h1Ref}
          tabIndex={-1}
          className="text-2xl font-bold text-slate-900 break-words md:text-3xl focus:outline-none"
        >
          {ev.title}
        </h1>
        {(timeBadge || roleBadge) && (
          <div className="flex flex-wrap gap-2">
            {timeBadge}
            {roleBadge}
          </div>
        )}
      </div>

      {/* Satu grid: mobile urut info → aksi → latar belakang → peserta; desktop aksi di kolom kanan. */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,1fr)_300px] md:grid-rows-[auto_auto_1fr] md:items-start">
        <div className="min-w-0 md:col-start-1 md:row-start-1">{infoCard}</div>
        <div className="min-w-0 md:sticky md:top-4 md:col-start-2 md:row-start-1 md:row-span-3">{actionCard}</div>

        <div className="flex min-w-0 flex-col gap-6 md:col-start-1 md:row-start-2">
          <section className="flex flex-col gap-1">
            <h2 className="text-sm font-semibold text-slate-900">Latar belakang yang dicari</h2>
            <p className="text-sm text-slate-700 break-words">
              {ev.desiredBackground || "Terbuka untuk semua latar belakang."}
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-slate-900">
              Peserta ({ev.participantCount}/{ev.maxParticipants})
            </h2>
            <ul role="list" className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {peopleList.map((p) => (
                <li key={p.id} className="flex min-w-0 items-center gap-3 rounded-xl px-2 py-2">
                  <Avatar name={p.name} image={p.image} />
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-sm font-medium text-slate-900">{p.name || MSG.noName}</span>
                      {p.isHost && (
                        <span className="shrink-0 rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">
                          Penyelenggara
                        </span>
                      )}
                    </div>
                    {!p.isHost && <p className={HELP}>Bergabung <WaktuSesi date={p.joinedAt} format="bergabung" /></p>}
                  </div>
                </li>
              ))}
              {sisa > 0 && (
                <li className="flex items-center justify-center min-h-11 rounded-xl border border-dashed border-slate-300 text-sm text-slate-500">
                  {sisa} slot tersisa
                </li>
              )}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function EventDetailPage() {
  return (
    <Suspense fallback={<Skeleton />}>
      <EventDetail />
    </Suspense>
  );
}
