import { NextResponse } from "next/server";
import bcrypt from "bcrypt";
import { prisma } from "@/lib/db";
import { hashResetToken, isRawResetToken } from "@/lib/reset-token";
import { PASSWORD_MIN_MESSAGE, isValidPassword } from "@/lib/password";

const INVALID_TOKEN = "Link reset tidak valid atau sudah kedaluwarsa";

export async function POST(req) {
  let body;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body harus JSON" }, { status: 400 });
  }

  const token = body?.token;
  const newPassword = body?.newPassword;

  if (!isRawResetToken(token)) {
    return NextResponse.json({ error: INVALID_TOKEN }, { status: 400 });
  }
  if (!isValidPassword(newPassword)) {
    return NextResponse.json({ error: PASSWORD_MIN_MESSAGE }, { status: 400 });
  }

  try {
    const hashed = await bcrypt.hash(newPassword, 10);
    // Satu query atomik: hanya token yang cocok dan belum kedaluwarsa,
    // lalu token langsung dihapus (sekali pakai, aman untuk request bersamaan).
    const { count } = await prisma.user.updateMany({
      where: {
        resetToken: hashResetToken(token),
        resetExpires: { gt: new Date() },
      },
      data: { password: hashed, resetToken: null, resetExpires: null },
    });
    if (count === 0) {
      return NextResponse.json({ error: INVALID_TOKEN }, { status: 400 });
    }
  } catch (err) {
    console.error("POST /api/reset-password gagal", err?.code ?? err?.name);
    return NextResponse.json(
      { error: "Terjadi kesalahan di server" },
      { status: 500 }
    );
  }

  return NextResponse.json({ message: "Password berhasil direset" });
}
