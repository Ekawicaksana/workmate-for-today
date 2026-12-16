import { prisma } from "@/lib/db";

const APP = "Workmate for Today";

// Judul tab halaman detail. Di server, supaya tidak ditimpa metadata layout root
// saat navigasi klien (mis. router.replace yang menghapus ?dibuat=1).
// Hanya membaca `title` (data publik, sama dengan GET /api/events/[id]).
export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const event = await prisma.event.findUnique({
      where: { id: String(id) },
      select: { title: true },
    });
    return { title: event ? `${event.title} · ${APP}` : `Sesi tidak ditemukan · ${APP}` };
  } catch {
    return { title: APP };
  }
}

export default function EventDetailLayout({ children }) {
  return children;
}
