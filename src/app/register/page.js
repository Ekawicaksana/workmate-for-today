"use client";
import Link from "next/link";
import { Suspense, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ERROR_BOX, LINK, withCallback } from "@/components/akun";
import AlertUlang from "@/components/sesi/AlertUlang";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_SANDI = 8;
const GAGAL = "Pendaftaran gagal. Periksa koneksi lalu coba lagi.";

function validasi(form) {
  const err = {};
  if (!EMAIL_RE.test(form.email.trim())) err.email = "Masukkan email yang valid.";
  if (form.password.length < MIN_SANDI) err.password = `Kata sandi minimal ${MIN_SANDI} karakter.`;
  return err;
}

function FieldError({ id, message }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 flex gap-1 text-sm text-red-600">
      <span aria-hidden="true">⚠</span>
      <span>{message}</span>
    </p>
  );
}

export default function RegisterPage() {
  // useSearchParams butuh Suspense boundary agar halaman bisa di-prerender.
  return (
    <Suspense fallback={null}>
      <Register />
    </Suspense>
  );
}

function Register() {
  const router = useRouter();
  const params = useSearchParams();
  const callbackUrl = params.get("callbackUrl");
  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  // R6: kunci per kirim supaya pesan yang sama diumumkan ulang.
  const [kirim, setKirim] = useState(0);
  const [loading, setLoading] = useState(false);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  const ubah = (name) => (e) => {
    const next = { ...form, [name]: e.target.value };
    setForm(next);
    // Setelah pernah error, perbarui pesan field itu saat mengetik.
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: validasi(next)[name] }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;
    setServerError("");
    const err = validasi(form);
    setErrors(err);
    if (err.email) return emailRef.current?.focus();
    if (err.password) return passwordRef.current?.focus();

    setLoading(true);
    setKirim((k) => k + 1);
    try {
      const res = await fetch("/api/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email.trim(), password: form.password }),
      });
      if (res.ok) {
        router.push(withCallback("/login", callbackUrl, { terdaftar: "1" }));
        return;
      }
      const data = await res.json().catch(() => null);
      setServerError(typeof data?.error === "string" && data.error ? data.error : GAGAL);
    } catch {
      setServerError(GAGAL);
    }
    setLoading(false);
  }

  const fieldClass = (name) =>
    `input min-h-11 focus:outline-none focus:ring-2 ${
      errors[name] ? "border-red-500 focus:ring-red-500" : "focus:ring-sky-500 focus:border-sky-500"
    }`;

  return (
    <div className="card max-w-sm mx-auto mt-12">
      <h1 className="text-xl font-bold mb-4">Daftar</h1>
      <AlertUlang tampil={!!serverError} kunci={kirim} className={`${ERROR_BOX} mb-4`}>
        <span aria-hidden="true">⚠ </span>
        {serverError}
      </AlertUlang>
      <form onSubmit={handleSubmit} noValidate className="stack">
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <input
            ref={emailRef}
            id="email"
            type="email"
            autoComplete="email"
            className={fieldClass("email")}
            placeholder="nama@email.com"
            value={form.email}
            onChange={ubah("email")}
            aria-invalid={errors.email ? "true" : undefined}
            aria-describedby={errors.email ? "email-error" : undefined}
          />
          <FieldError id="email-error" message={errors.email} />
        </div>
        <div>
          <label className="label" htmlFor="password">
            Kata sandi
          </label>
          <input
            ref={passwordRef}
            id="password"
            type="password"
            autoComplete="new-password"
            className={fieldClass("password")}
            value={form.password}
            onChange={ubah("password")}
            aria-invalid={errors.password ? "true" : undefined}
            aria-describedby={`password-help${errors.password ? " password-error" : ""}`}
          />
          <p id="password-help" className="small mt-1">
            Minimal {MIN_SANDI} karakter.
          </p>
          <FieldError id="password-error" message={errors.password} />
        </div>
        <button
          type="submit"
          className="btn justify-center mt-2 min-h-11 disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-not-allowed"
          disabled={loading}
        >
          {loading ? "Mendaftarkan…" : "Daftar"}
        </button>
      </form>
      <p className="mt-4 text-center text-sm text-slate-600">
        Sudah punya akun?{" "}
        <Link href={withCallback("/login", callbackUrl)} className={LINK}>
          Masuk
        </Link>
      </p>
    </div>
  );
}
