import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { getUserHistory } from "@/lib/history";
import HistoryCard from "./components/HistoryCard";
import { ResetJamCoba } from "./components/jamCobaLagi";
import { BACK_LINK, H1, INLINE_LINK, LIST, PRIMARY_BTN, SECONDARY_BTN, WRAPPER } from "./components/classes";

export const dynamic = "force-dynamic";
export const metadata = { title: "Riwayat Sesi · Workmate for Today" };

const SELESAI_TAMPIL = 5;

function Group({ title, items, emptyText, now, collapse = false }) {
  const shown = collapse ? items.slice(0, SELESAI_TAMPIL) : items;
  const rest = collapse ? items.slice(SELESAI_TAMPIL) : [];
  return (
    <div className="flex flex-col">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
        {title} ({items.length})
      </h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul role="list" className={LIST}>
          {shown.map((s) => (
            <HistoryCard key={s.id} session={s} now={now} />
          ))}
        </ul>
      )}
      {rest.length > 0 && (
        <details className="group mt-2">
          <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-2 text-sm font-semibold text-sky-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 list-none [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="transition group-open:rotate-90 motion-reduce:transition-none">
              ▸
            </span>
            <span className="group-open:hidden">Tampilkan {rest.length} sesi selesai lainnya</span>
            <span className="hidden group-open:inline">Sembunyikan</span>
          </summary>
          <ul role="list" className={LIST}>
            {rest.map((s) => (
              <HistoryCard key={s.id} session={s} now={now} />
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}

function Section({ id, title, items, empty, now }) {
  const upcoming = items.filter((s) => !s.hasEnded);
  const ended = items.filter((s) => s.hasEnded);
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4">
      <h2 id={id} className="text-lg font-bold text-slate-900">
        {title} <span className="font-normal text-slate-500">({items.length})</span>
      </h2>
      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 p-4 text-sm text-slate-600">
          {empty.text}{" "}
          <Link href={empty.href} className={INLINE_LINK}>
            {empty.link}
          </Link>
        </p>
      ) : (
        <>
          <Group title="Akan datang" items={upcoming} emptyText="Tidak ada sesi yang akan datang." now={now} />
          <Group title="Selesai" items={ended} emptyText="Belum ada sesi yang selesai." now={now} collapse />
        </>
      )}
    </section>
  );
}

export default async function HistoryPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?callbackUrl=%2Fhistory");

  // Error dibiarkan dilempar supaya error.js (S3) yang menangani.
  const { hosted, joined } = await getUserHistory(user.id);
  const now = new Date();
  const kosongTotal = hosted.length === 0 && joined.length === 0;

  return (
    <div className={WRAPPER}>
      <ResetJamCoba />
      <div>
        <Link href="/dashboard" className={BACK_LINK}>
          <span aria-hidden="true">←</span> Kembali ke sesi terdekat
        </Link>
        <h1 className={H1}>Riwayat Sesi</h1>
        <p className="mt-1 text-sm text-slate-600">Sesi yang kamu buat dan kamu ikuti.</p>
      </div>

      {kosongTotal ? (
        <div className="card flex flex-col items-center gap-3 text-center">
          <span aria-hidden="true" className="text-4xl">
            ☕
          </span>
          <h2 className="text-lg font-bold text-slate-900">Belum ada riwayat sesi</h2>
          <p className="text-sm text-slate-600">Sesi yang kamu buat atau ikuti akan muncul di sini.</p>
          <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
            <Link href="/events/new" className={PRIMARY_BTN}>
              + Buat sesi
            </Link>
            <Link href="/dashboard#sesi-terdekat" className={SECONDARY_BTN}>
              Cari sesi terdekat
            </Link>
          </div>
        </div>
      ) : (
        <>
          <Section
            id="riwayat-host"
            title="Sesi yang Kamu Buat"
            items={hosted}
            now={now}
            empty={{ text: "Kamu belum pernah membuat sesi.", link: "Buat sesi", href: "/events/new" }}
          />
          <Section
            id="riwayat-ikut"
            title="Sesi yang Kamu Ikuti"
            items={joined}
            now={now}
            empty={{
              text: "Kamu belum ikut sesi orang lain.",
              link: "Cari sesi terdekat",
              href: "/dashboard#sesi-terdekat",
            }}
          />
        </>
      )}
    </div>
  );
}
