import { H1, WRAPPER } from "./components/classes";

// S1: skeleton saat data riwayat diambil di server.
export default function HistoryLoading() {
  const bar = "h-4 rounded bg-slate-200";
  return (
    <div className={WRAPPER} aria-busy="true">
      <div>
        <div aria-hidden="true" className="h-11" />
        <h1 className={H1}>Riwayat Sesi</h1>
        <p className="mt-1 text-sm text-slate-600">Sesi yang kamu buat dan kamu ikuti.</p>
      </div>
      <span className="sr-only">Memuat riwayat sesi…</span>
      {[0, 1].map((blok) => (
        <div key={blok} aria-hidden="true" className="flex flex-col gap-4">
          <div className="h-6 w-56 rounded bg-slate-200 animate-pulse motion-reduce:animate-none" />
          <div className="grid grid-cols-1! gap-4! md:grid-cols-2!">
            {[0, 1].map((k) => (
              <div key={k} className="card flex flex-col gap-3 animate-pulse motion-reduce:animate-none">
                <div className={`${bar} w-3/4`} />
                <div className={`${bar} w-1/2`} />
                <div className={`${bar} w-2/3`} />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
