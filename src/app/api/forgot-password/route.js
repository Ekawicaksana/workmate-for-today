import { NextResponse, after } from "next/server";
import { prisma } from "@/lib/db";
import { createResetToken } from "@/lib/reset-token";

// Respons sama untuk email terdaftar atau tidak, supaya tidak bisa dipakai
// untuk menebak email mana yang punya akun.
const GENERIC_MESSAGE = "Kalau email terdaftar, link reset sudah dikirim";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body harus JSON" }, { status: 400 });
  }

  const email =
    typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!email) {
    return NextResponse.json({ error: "Email wajib diisi" }, { status: 400 });
  }

  // B18-1: kerja DB dijalankan setelah respons terkirim (after), jadi waktu
  // respons sama untuk email terdaftar atau tidak. Error hanya dicatat.
  after(async () => {
    try {
      // Token mentah (createResetToken().token) hanya untuk link di email.
      const { tokenHash, expires } = createResetToken();
      // updateMany: tidak error kalau email tidak ada.
      await prisma.user.updateMany({
        where: { email },
        data: { resetToken: tokenHash, resetExpires: expires },
      });
      // TODO: kirim email berisi /reset-password?token=<token mentah>.
      // Jangan pernah log link atau token.
    } catch (err) {
      console.error("POST /api/forgot-password gagal", err?.code ?? err?.name);
    }
  });

  return NextResponse.json({ message: GENERIC_MESSAGE });
}
