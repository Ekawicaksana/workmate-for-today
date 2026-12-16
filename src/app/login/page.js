"use client";
import Link from "next/link";
import { signIn } from "next-auth/react";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { ERROR_BOX, LINK, SUCCESS_BOX, withCallback } from "@/components/akun";

const DEFAULT_CALLBACK = "/dashboard";
const CREDENTIALS_ERROR = "Email atau kata sandi salah.";

// Hanya terima tujuan di situs ini. Browser membuang tab/newline dan menganggap
// "\" sama dengan "/", jadi "/\t/evil.com" bisa jadi "//evil.com". Karena itu
// tolak karakter kontrol & backslash, lalu parse dan wajibkan origin yang sama.
// Path hasil normalisasi juga bisa jadi "//host" ("/.//evil.com", "/%2e//evil.com"),
// jadi tolak itu juga dan kembalikan URL absolut milik origin sendiri (url.href).
function safeCallbackUrl(value) {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    /[\x00-\x1F\x7F\\]/.test(value) ||
    typeof window === "undefined"
  ) {
    return DEFAULT_CALLBACK;
  }
  try {
    const origin = window.location.origin;
    const url = new URL(value, origin);
    if (url.origin !== origin) return DEFAULT_CALLBACK;
    if (url.pathname.startsWith("//") || url.pathname.startsWith("/\\")) {
      return DEFAULT_CALLBACK;
    }
    return url.href;
  } catch {
    return DEFAULT_CALLBACK;
  }
}

export default function LoginPage() {
  // useSearchParams butuh Suspense boundary agar halaman bisa di-prerender.
  return (
    <Suspense fallback={null}>
      <Login />
    </Suspense>
  );
}

function Login() {
  const params = useSearchParams();
  const rawCallback = params.get("callbackUrl");
  const callbackUrl = safeCallbackUrl(rawCallback);
  const terdaftar = params.get("terdaftar") === "1";
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState(
    params.get("error") === "CredentialsSignin" ? CREDENTIALS_ERROR : ""
  );
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const res = await signIn("credentials", {
      ...form,
      redirect: false,
      callbackUrl,
    });
    if (!res || res.error) {
      setError(CREDENTIALS_ERROR);
      setLoading(false);
      return;
    }
    // Navigasi penuh supaya halaman server membaca session yang baru.
    window.location.assign(callbackUrl);
  };

  return (
    <div className="card max-w-sm mx-auto mt-12">
      <h1 className="text-xl font-bold mb-4">Masuk</h1>
      {terdaftar && (
        <p role="status" className={`${SUCCESS_BOX} mb-4`}>
          Akun berhasil dibuat. Silakan masuk.
        </p>
      )}
      <form onSubmit={handleLogin} className="stack">
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          autoComplete="email"
          className="input"
          placeholder="nama@email.com"
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <label className="label" htmlFor="password">
          Kata sandi
        </label>
        <input
          id="password"
          type="password"
          autoComplete="current-password"
          className="input"
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        {error && (
          <p className={`${ERROR_BOX} mt-2`} role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          className="btn justify-center mt-2"
          disabled={loading}
        >
          {loading ? "Memproses…" : "Masuk"}
        </button>
      </form>

      <button
        type="button"
        className="w-full mt-3 border border-gray-300 rounded-xl py-2.5 font-semibold hover:bg-gray-50"
        onClick={() => signIn("google", { callbackUrl })}
      >
        Masuk dengan Google
      </button>

      {/* Link "Lupa kata sandi?" belum ditampilkan: fitur kirim email reset belum ada (keputusan PM). */}
      <p className="mt-4 text-center text-sm text-slate-600">
        Belum punya akun?{" "}
        <Link href={withCallback("/register", rawCallback)} className={LINK}>
          Daftar
        </Link>
      </p>
    </div>
  );
}
