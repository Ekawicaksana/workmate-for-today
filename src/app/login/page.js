"use client";
import { signIn } from "next-auth/react";
import { useState } from "react";

export default function Login() {
  const [form, setForm] = useState({ email: "", password: "" });

  const handleLogin = async (e) => {
    e.preventDefault();
    await signIn("credentials", {
      ...form,
      redirect: true,
      callbackUrl: "/",
    });
  };

  return (
    <div className="card max-w-sm mx-auto mt-12">
      <h1 className="text-xl font-bold mb-4">Login</h1>
      <form onSubmit={handleLogin} className="stack">
        <label className="label" htmlFor="email">
          Email
        </label>
        <input
          id="email"
          type="email"
          className="input"
          placeholder="Email"
          onChange={(e) => setForm({ ...form, email: e.target.value })}
        />
        <label className="label" htmlFor="password">
          Password
        </label>
        <input
          id="password"
          type="password"
          className="input"
          placeholder="Password"
          onChange={(e) => setForm({ ...form, password: e.target.value })}
        />
        <button type="submit" className="btn justify-center mt-2">
          Login
        </button>
      </form>

      <button
        type="button"
        className="w-full mt-3 border border-gray-300 rounded-xl py-2.5 font-semibold hover:bg-gray-50"
        onClick={() => signIn("google", { callbackUrl: "/dashboard" })}
      >
        Login with Google
      </button>
    </div>
  );
}
