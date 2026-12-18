"use client";
import { useState } from "react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [msg, setMsg] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    const res = await fetch("/api/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({}));
    setMsg(data.message || data.error || "Terjadi kesalahan, coba lagi");
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Lupa kata sandi?</h2>
      <input
        placeholder="Masukkan email"
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit">Kirim Link Reset</button>
      <p>{msg}</p>
    </form>
  );
}
