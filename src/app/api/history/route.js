import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Silakan login dulu" }, { status: 401 });
  }
  const created = await prisma.event.findMany({
    where: { createdById: user.id },
    orderBy: { date: "desc" },
    include: { participants: true },
  });
  const joined = await prisma.participation.findMany({
    where: { userId: user.id },
    include: { event: { include: { participants: true } } },
    orderBy: { joinedAt: "desc" },
  });
  return NextResponse.json({ user, created, joined });
}
