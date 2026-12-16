import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getUserHistory } from "@/lib/history";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login dulu" }, { status: 401 });
  }
  try {
    const { hosted, joined } = await getUserHistory(user.id);
    return NextResponse.json({ hosted, joined });
  } catch (err) {
    console.error("GET /api/users/me/participations gagal", err);
    return NextResponse.json({ error: "Terjadi kesalahan di server" }, { status: 500 });
  }
}
