"use client";
import { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";

export default function ResetPasswordPage() {
  // useSearchParams butuh Suspense boundary agar halaman bisa di-prerender.
  return (
    <Suspense fallback={null}>
      <ResetPassword />
    </Suspense>
  );
}

function ResetPassword() {
  const [newPassword, setNewPassword] = useState("");
  const [msg, setMsg] = useState("");
  const params = useSearchParams();
  const router = useRouter();

  const token = params.get("token");

  async function handleSubmit(e) {
    e.preventDefault();
    const res = await fetch("/api/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    });

    const data = await res.json().catch(() => ({}));
    setMsg(data.message || data.error || "Terjadi kesalahan, coba lagi");

    if (res.ok) {
      setTimeout(() => router.push("/login"), 1500);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Buat kata sandi baru</h2>
      <input
        type="password"
        placeholder="Kata sandi baru"
        onChange={(e) => setNewPassword(e.target.value)}
      />
      <button type="submit">Simpan kata sandi</button>
      <p>{msg}</p>
    </form>
  );
}
