// src/app/events/new/page.js
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import AlertUlang, { CatatanCobaLagi } from "@/components/sesi/AlertUlang";

// Spek: Shared/Workmate/design/task-2-buat-sesi.md
const DURATIONS = [
  { value: 60, label: "1 jam" },
  { value: 90, label: "1,5 jam" },
  { value: 120, label: "2 jam" },
  { value: 180, label: "3 jam" },
  { value: 240, label: "4 jam" },
  { value: 360, label: "6 jam" },
  { value: 480, label: "8 jam" },
];
const LOW_ACCURACY_M = 500;

const FIELD_LABELS = {
  title: "Judul sesi",
  date: "Waktu mulai",
  durationMinutes: "Durasi",
  maxParticipants: "Kapasitas",
  desiredBackground: "Latar belakang yang dicari",
  locationName: "Nama tempat",
  locationAddress: "Alamat",
  location: "Lokasi sesi",
};
// Urutan tampil di halaman, untuk ringkasan & fokus.
const FIELD_ORDER = [
  "title",
  "date",
  "durationMinutes",
  "maxParticipants",
  "desiredBackground",
  "locationName",
  "locationAddress",
  "location",
];

const INITIAL_FORM = {
  title: "",
  date: "",
  durationMinutes: "120",
  maxParticipants: "4",
  desiredBackground: "",
  locationName: "",
  locationAddress: "",
};

const GEO_ERRORS = {
  denied:
    "Izin lokasi ditolak. Lokasi wajib untuk membuat sesi. Aktifkan izin lokasi untuk situs ini di pengaturan browser, lalu coba lagi.",
  unavailable:
    "Lokasi tidak bisa ditemukan. Pastikan GPS/layanan lokasi aktif, lalu coba lagi.",
  timeout:
    "Pencarian lokasi terlalu lama. Coba lagi di tempat dengan sinyal lebih baik.",
  unsupported:
    "Browser kamu tidak mendukung lokasi. Lokasi wajib untuk membuat sesi, coba buka di browser lain (Chrome, Safari, Firefox versi terbaru).",
};

function validateField(name, form, location) {
  const v = typeof form[name] === "string" ? form[name].trim() : form[name];
  switch (name) {
    case "title":
      if (!v) return "Judul wajib diisi.";
      if (v.length < 3) return "Judul minimal 3 karakter.";
      if (v.length > 100) return "Judul maksimal 100 karakter.";
      return "";
    case "date": {
      if (!v) return "Waktu mulai wajib diisi.";
      const d = new Date(v);
      if (Number.isNaN(d.getTime())) return "Waktu mulai wajib diisi.";
      if (d.getTime() <= Date.now()) return "Waktu mulai harus setelah sekarang.";
      return "";
    }
    case "durationMinutes":
      return DURATIONS.some((o) => String(o.value) === v)
        ? ""
        : "Pilih durasi dari daftar.";
    case "maxParticipants": {
      if (v === "") return "Kapasitas wajib diisi.";
      const n = Number(v);
      if (!Number.isInteger(n) || n < 2 || n > 20)
        return "Kapasitas harus 2 sampai 20 orang.";
      return "";
    }
    case "desiredBackground":
      return v.length > 100 ? "Maksimal 100 karakter." : "";
    case "locationName":
      if (!v) return "Nama tempat wajib diisi.";
      if (v.length < 2) return "Nama tempat minimal 2 karakter.";
      if (v.length > 100) return "Nama tempat maksimal 100 karakter.";
      return "";
    case "locationAddress":
      return v.length > 200 ? "Alamat maksimal 200 karakter." : "";
    case "location":
      return location ? "" : "Lokasi wajib diambil untuk membuat sesi.";
    default:
      return "";
  }
}

function validateAll(form, location) {
  const errors = {};
  for (const name of FIELD_ORDER) {
    const msg = validateField(name, form, location);
    if (msg) errors[name] = msg;
  }
  return errors;
}

// Nilai `min` untuk datetime-local: sekarang (waktu lokal), dibulatkan ke menit.
function nowLocalInputValue() {
  const d = new Date();
  d.setSeconds(0, 0);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function Spinner() {
  return (
    <span
      aria-hidden="true"
      className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent motion-reduce:animate-none"
    />
  );
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-sm text-red-600 flex gap-1">
      <span aria-hidden="true">⚠</span>
      <span>{message}</span>
    </p>
  );
}

function RequiredMark() {
  return (
    <span aria-hidden="true" className="text-red-600">
      {" "}
      *
    </span>
  );
}

export default function CreateEventPage() {
  const router = useRouter();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [showSummary, setShowSummary] = useState(false);
  const [otherErrors, setOtherErrors] = useState([]); // pesan server untuk key tak dikenal
  const [minDate, setMinDate] = useState("");

  // Lokasi: idle | loading | ok | denied | unavailable | timeout | unsupported
  const [geoStatus, setGeoStatus] = useState("idle");
  const [location, setLocation] = useState(null); // { latitude, longitude, accuracy }
  const [geoCoba, setGeoCoba] = useState({ kunci: 0, jam: null }); // D8: percobaan ulang lokasi

  // Submit: idle | loading | success
  const [submitStatus, setSubmitStatus] = useState("idle");
  const [banner, setBanner] = useState(null); // { type: "server" | "auth", message }

  const summaryRef = useRef(null);
  const focusTarget = useRef(null);

  useEffect(() => {
    setMinDate(nowLocalInputValue());
    const geoOk =
      typeof navigator !== "undefined" &&
      "geolocation" in navigator &&
      window.isSecureContext !== false;
    if (!geoOk) setGeoStatus("unsupported");
  }, []);

  // Pindahkan fokus setelah ringkasan error ter-render.
  useEffect(() => {
    const target = focusTarget.current;
    if (!target) return;
    focusTarget.current = null;
    if (target === "summary") summaryRef.current?.focus();
    else document.getElementById(target === "location" ? "locate-btn" : target)?.focus();
  }, [errors, showSummary]);

  const busy = submitStatus !== "idle";

  function handleChange(e) {
    const { name, value } = e.target;
    const next = { ...form, [name]: value };
    setForm(next);
    // Setelah pernah error (atau disentuh), perbarui error saat mengetik.
    if (errors[name]) {
      const msg = validateField(name, next, location);
      setErrors((prev) => {
        const copy = { ...prev };
        if (msg) copy[name] = msg;
        else delete copy[name];
        return copy;
      });
    }
  }

  function handleBlur(e) {
    // Fokus pindah ke tombol (submit, "Pakai lokasi saya sekarang", "Coba lagi", dll.):
    // jangan validasi di sini. Pesan error yang muncul menggeser tombol di antara
    // mousedown dan mouseup sehingga klik hilang. Submit tetap memvalidasi semua field.
    if (e.relatedTarget?.tagName === "BUTTON") return;
    const { name } = e.target;
    const msg = validateField(name, form, location);
    setErrors((prev) => {
      const copy = { ...prev };
      if (msg) copy[name] = msg;
      else delete copy[name];
      return copy;
    });
  }

  function requestLocation() {
    if (
      typeof navigator === "undefined" ||
      !("geolocation" in navigator) ||
      window.isSecureContext === false
    ) {
      setGeoStatus("unsupported");
      return;
    }
    setGeoStatus("loading");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        setGeoStatus("ok");
        setErrors((prev) => {
          if (!prev.location) return prev;
          const copy = { ...prev };
          delete copy.location;
          return copy;
        });
      },
      (err) => {
        setLocation(null);
        if (err.code === 1) setGeoStatus("denied");
        else if (err.code === 3) setGeoStatus("timeout");
        else setGeoStatus("unavailable");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }

  function retryLocation() {
    setGeoCoba((c) => ({ kunci: c.kunci + 1, jam: new Date() }));
    requestLocation();
  }

  function showErrors(next, other = []) {
    setErrors(next);
    setOtherErrors(other);
    const keys = FIELD_ORDER.filter((k) => next[k]);
    setShowSummary(keys.length + other.length > 0);
    focusTarget.current = keys.length === 1 && other.length === 0 ? keys[0] : "summary";
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (busy) return;
    setBanner(null);

    const clientErrors = validateAll(form, location);
    if (Object.keys(clientErrors).length > 0) {
      showErrors(clientErrors);
      return;
    }
    setShowSummary(false);

    const optional = (v) => (v.trim() === "" ? null : v.trim());
    const payload = {
      title: form.title.trim(),
      date: new Date(form.date).toISOString(),
      durationMinutes: Number(form.durationMinutes),
      locationName: form.locationName.trim(),
      locationAddress: optional(form.locationAddress),
      maxParticipants: Number(form.maxParticipants),
      desiredBackground: optional(form.desiredBackground),
      latitude: location.latitude,
      longitude: location.longitude,
    };

    setSubmitStatus("loading");
    let res;
    let data = null;
    try {
      res = await fetch("/api/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      data = await res.json().catch(() => null);
    } catch {
      setSubmitStatus("idle");
      setBanner({ type: "server" });
      return;
    }

    if (res.status === 201 && data?.id) {
      setSubmitStatus("success");
      router.replace(`/events/${data.id}?dibuat=1`);
      return;
    }

    setSubmitStatus("idle");
    if (res.status === 401) {
      setBanner({ type: "auth" });
      return;
    }
    if (res.status === 400 && data?.fields && typeof data.fields === "object") {
      const next = {};
      const other = [];
      for (const [key, msg] of Object.entries(data.fields)) {
        const field = key === "latitude" || key === "longitude" ? "location" : key;
        if (FIELD_LABELS[field]) {
          if (!next[field]) next[field] = String(msg);
        } else if (!other.includes(String(msg))) {
          other.push(String(msg)); // key tak dikenal → ringkasan atas form
        }
      }
      if (Object.keys(next).length > 0 || other.length > 0) {
        showErrors(next, other);
        return;
      }
    }
    if (res.status === 400 && typeof data?.error === "string") {
      setBanner({ type: "server", message: data.error });
      return;
    }
    setBanner({ type: "server" });
  }

  const errorKeys = FIELD_ORDER.filter((k) => errors[k]);

  // Props aksesibilitas umum untuk input.
  function fieldProps(name, { help = false, required = false, base = "input" } = {}) {
    const describedBy = [help && `${name}-help`, errors[name] && `${name}-error`]
      .filter(Boolean)
      .join(" ");
    return {
      id: name,
      name,
      value: form[name],
      onChange: handleChange,
      onBlur: handleBlur,
      "aria-invalid": errors[name] ? "true" : undefined,
      "aria-describedby": describedBy || undefined,
      "aria-required": required ? "true" : undefined,
      className: `${base} min-h-11 focus:outline-none focus:ring-2 ${
        errors[name]
          ? "border-red-500 focus:ring-red-500"
          : "focus:ring-sky-500 focus:border-sky-500"
      }`,
    };
  }

  const geoError = ["denied", "unavailable", "timeout", "unsupported"].includes(geoStatus);
  const canRetry = geoError && geoStatus !== "unsupported";
  const submitDisabled = !location || busy;

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-6 md:py-10">
      <Link
        href="/dashboard"
        className="small inline-flex items-center gap-1 underline-offset-2 hover:text-slate-900 hover:underline"
      >
        <span aria-hidden="true">←</span> Kembali ke sesi terdekat
      </Link>

      <h1 className="mt-4 text-2xl font-bold text-slate-900">Buat Sesi</h1>
      <p className="small mt-1">Ajak orang kerja bareng di tempatmu sekarang.</p>
      <p className="small mb-6 mt-1">
        Tanda <span className="text-red-600">*</span> wajib diisi.
      </p>

      {banner?.type === "server" && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800"
        >
          <span aria-hidden="true">⚠</span>
          <span className="flex-1">
            {banner.message || "Sesi gagal disimpan. Periksa koneksi lalu coba lagi."}
          </span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            aria-label="Tutup pesan"
            className="px-1 font-bold leading-none hover:text-red-950"
          >
            ✕
          </button>
        </div>
      )}

      {banner?.type === "auth" && (
        <div
          role="alert"
          className="mb-4 rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm text-amber-800"
        >
          <span aria-hidden="true">⚠ </span>
          Waktu masukmu sudah habis. Masuk lagi untuk melanjutkan.{" "}
          <Link
            href="/login?callbackUrl=/events/new"
            className="font-semibold underline underline-offset-2"
          >
            Masuk
          </Link>
        </div>
      )}

      {showSummary && errorKeys.length + otherErrors.length > 0 && (
        <div
          ref={summaryRef}
          tabIndex={-1}
          role="alert"
          className="mb-4 rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800 focus:outline-none focus:ring-2 focus:ring-red-500"
        >
          <p className="font-semibold">
            <span aria-hidden="true">⚠ </span>
            Periksa lagi {errorKeys.length + otherErrors.length} isian yang ditandai:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {otherErrors.map((msg) => (
              <li key={msg}>{msg}</li>
            ))}
            {errorKeys.map((k) => (
              <li key={k}>
                <a
                  href={`#${k === "location" ? "locate-btn" : k}`}
                  className="underline underline-offset-2"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById(k === "location" ? "locate-btn" : k)?.focus();
                  }}
                >
                  {FIELD_LABELS[k]}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmit}
        aria-busy={busy ? "true" : undefined}
        className="stack gap-6"
      >
        <fieldset disabled={busy} className="card stack gap-4 min-w-0">
          <legend className="sr-only">Detail sesi</legend>

          <div>
            <label className="label" htmlFor="title">
              Judul sesi
              <RequiredMark />
            </label>
            <input
              type="text"
              maxLength={100}
              autoComplete="off"
              placeholder="Contoh: Fokus nulis skripsi bareng"
              {...fieldProps("title", { required: true })}
            />
            <FieldError id="title-error" message={errors.title} />
          </div>

          <div className="flex flex-col gap-4 md:flex-row *:min-w-0 md:*:flex-1">
            <div>
              <label className="label" htmlFor="date">
                Waktu mulai
                <RequiredMark />
              </label>
              <input
                type="datetime-local"
                min={minDate || undefined}
                {...fieldProps("date", { help: true, required: true })}
              />
              <p id="date-help" className="small mt-1">
                Sesuai jam di perangkatmu.
              </p>
              <FieldError id="date-error" message={errors.date} />
            </div>

            <div>
              <label className="label" htmlFor="durationMinutes">
                Durasi
                <RequiredMark />
              </label>
              <select
                {...fieldProps("durationMinutes", { required: true, base: "select bg-white" })}
              >
                {DURATIONS.map((o) => (
                  <option key={o.value} value={String(o.value)}>
                    {o.label}
                  </option>
                ))}
              </select>
              <FieldError id="durationMinutes-error" message={errors.durationMinutes} />
            </div>
          </div>

          <div>
            <label className="label" htmlFor="maxParticipants">
              Kapasitas (termasuk kamu)
              <RequiredMark />
            </label>
            <input
              type="number"
              inputMode="numeric"
              min={2}
              max={20}
              step={1}
              {...fieldProps("maxParticipants", { help: true, required: true })}
            />
            <p id="maxParticipants-help" className="small mt-1">
              Kamu otomatis jadi peserta pertama. Minimal 2, maksimal 20 orang.
            </p>
            <FieldError id="maxParticipants-error" message={errors.maxParticipants} />
          </div>

          <div>
            <label className="label" htmlFor="desiredBackground">
              Latar belakang yang dicari (opsional)
            </label>
            <input
              type="text"
              maxLength={100}
              placeholder="Contoh: Developer, desainer, penulis"
              {...fieldProps("desiredBackground")}
            />
            <FieldError id="desiredBackground-error" message={errors.desiredBackground} />
          </div>
        </fieldset>

        <fieldset disabled={busy} className="card stack gap-4 min-w-0">
          <legend className="sr-only">Tempat</legend>
          <h2 className="text-base font-semibold text-slate-900">Tempat</h2>

          <div>
            <label className="label" htmlFor="locationName">
              Nama tempat
              <RequiredMark />
            </label>
            <input
              type="text"
              maxLength={100}
              placeholder="Contoh: Kopi Kenangan SCBD"
              {...fieldProps("locationName", { required: true })}
            />
            <FieldError id="locationName-error" message={errors.locationName} />
          </div>

          <div>
            <label className="label" htmlFor="locationAddress">
              Alamat (opsional)
            </label>
            <input
              type="text"
              maxLength={200}
              autoComplete="street-address"
              placeholder="Contoh: Jl. Jend. Sudirman Kav. 52, Jakarta"
              {...fieldProps("locationAddress")}
            />
            <FieldError id="locationAddress-error" message={errors.locationAddress} />
          </div>

          <div className="stack gap-2">
            <p className="label mb-0" id="location-label">
              Lokasi sesi
              <RequiredMark />
            </p>
            <p id="location-help" className="small">
              Lokasi diambil dari GPS perangkatmu. Pastikan kamu sedang berada di tempat
              sesi, karena titik ini dipakai untuk pencarian sesi terdekat.
            </p>

            {geoStatus !== "ok" && (
              <button
                type="button"
                id="locate-btn"
                onClick={requestLocation}
                disabled={geoStatus === "loading" || geoStatus === "unsupported"}
                aria-busy={geoStatus === "loading" ? "true" : undefined}
                aria-describedby={`location-help${errors.location ? " location-error" : ""}`}
                className="w-full min-h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-sky-500 px-4 py-2.5 font-semibold text-sky-700 hover:bg-sky-50 focus:outline-none focus:ring-2 focus:ring-sky-500 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {geoStatus === "loading" ? (
                  <>
                    <Spinner /> Mencari lokasimu…
                  </>
                ) : (
                  <>
                    <span aria-hidden="true">◎</span> Pakai lokasi saya sekarang
                  </>
                )}
              </button>
            )}

            <div aria-live="polite">
              {geoStatus === "idle" && (
                <p className="small flex items-center gap-2">
                  <span aria-hidden="true">○</span> Belum ada lokasi
                </p>
              )}
              {geoStatus === "ok" && location && (
                <div
                  className={`rounded-xl border p-3 text-sm ${
                    location.accuracy > LOW_ACCURACY_M
                      ? "bg-amber-50 border-amber-200 text-amber-800"
                      : "bg-emerald-50 border-emerald-200 text-emerald-800"
                  }`}
                >
                  <p className="font-semibold">
                    Lokasi tersimpan ✓ (akurasi ±
                    {Math.round(location.accuracy).toLocaleString("id-ID")} m)
                  </p>
                  {location.accuracy > LOW_ACCURACY_M && (
                    <p className="mt-1">
                      <span aria-hidden="true">! </span>
                      Akurasi lokasi rendah. Coba perbarui lokasi di luar ruangan atau dekat
                      jendela.
                    </p>
                  )}
                  <button
                    type="button"
                    id="locate-btn"
                    onClick={requestLocation}
                    className="mt-1 min-h-11 inline-flex items-center font-semibold underline underline-offset-2 focus:outline-none focus:ring-2 focus:ring-sky-500 rounded"
                  >
                    Perbarui lokasi
                  </button>
                </div>
              )}
            </div>

            {/* Satu wadah role="alert" yang selalu ada (D8); `.stack` gap dinetralkan saat kosong. */}
            <AlertUlang
              tampil={geoError}
              kunci={`${geoStatus}-${geoCoba.kunci}`}
              className="rounded-xl bg-red-50 border border-red-200 p-3 text-sm text-red-800"
              classNameKosong="-mt-2"
            >
              <p>
                <span aria-hidden="true">⚠ </span>
                {GEO_ERRORS[geoStatus]}
              </p>
              <CatatanCobaLagi jam={geoCoba.jam} />
              {canRetry && (
                <button
                  type="button"
                  onClick={retryLocation}
                  className="mt-2 min-h-11 rounded-xl border border-red-300 bg-white px-4 py-2 font-semibold text-red-800 hover:bg-red-100 focus:outline-none focus:ring-2 focus:ring-red-500"
                >
                  Coba lagi
                </button>
              )}
            </AlertUlang>

            <FieldError id="location-error" message={errors.location} />
          </div>
        </fieldset>

        <div>
          <button
            type="submit"
            disabled={submitDisabled}
            aria-busy={busy ? "true" : undefined}
            aria-describedby={!location ? "submit-help" : undefined}
            className="btn w-full justify-center py-3 min-h-11 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed"
          >
            {busy ? (
              <>
                <Spinner /> Menyimpan…
              </>
            ) : (
              "Buat Sesi"
            )}
          </button>
          {!location && (
            <p id="submit-help" className="small mt-2 text-center">
              Ambil lokasi dulu untuk membuat sesi.
            </p>
          )}
        </div>
      </form>
    </main>
  );
}
