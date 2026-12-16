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
      <h2>Masukkan Password Baru</h2>
      <input
        type="password"
        placeholder="Password Baru"
        onChange={(e) => setNewPassword(e.target.value)}
      />
      <button type="submit">Reset Password</button>
      <p>{msg}</p>
    </form>
  );
}
