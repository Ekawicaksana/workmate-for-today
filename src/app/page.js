import Link from "next/link";
import { listUpcomingEvents } from "@/lib/events";
import EventCard from "@/components/EventCard";

export const dynamic = "force-dynamic";

export default async function Home() {
  // Hanya sesi yang belum selesai, urut dari waktu mulai terdekat (maks 50).
  const events = await listUpcomingEvents();
  const now = new Date();
  return (
    <>
      <section className="hero">
        <h1>Kerja bareng hari ini?</h1>
        <p>Umumkan sesi kerja bareng (WFC/WFA), ajak teman, dan bangun ritme kerja bareng komunitas.</p>
        <Link
          className="btn min-h-11 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2"
          href="/events/new"
        >
          + Buat sesi
        </Link>
      </section>
      {/* Tanpa .grid lama (12 kolom, I19-2): daftar memakai grid-cols eksplisit. */}
      <section aria-labelledby="sesi-terbuka">
        <h2 id="sesi-terbuka" className="text-xl font-bold text-slate-900">
          Sesi Terbuka
        </h2>
        {events.length === 0 ? (
          <div className="card mt-4">Belum ada sesi. Yuk buat yang pertama!</div>
        ) : (
          <ul role="list" className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {events.map((e) => (
              <EventCard key={e.id} event={e} now={now} />
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
