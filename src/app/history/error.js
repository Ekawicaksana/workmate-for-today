"use client";
import { startTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { H1, SECONDARY_BTN, WRAPPER } from "./components/classes";

// S3: query riwayat gagal. Pesan teknis tidak ditampilkan.
export default function HistoryError({ error, reset }) {
  const router = useRouter();

  useEffect(() => {
    console.error("Riwayat sesi gagal dimuat:", error?.digest || error?.message);
  }, [error]);

  // Server component perlu dirender ulang, jadi refresh lalu reset.
  const retry = () => {
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  return (
    <div className={WRAPPER}>
      <h1 className={H1}>Riwayat Sesi</h1>
      <div
        role="alert"
        className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        <p>Riwayat sesi gagal dimuat. Periksa koneksi lalu coba lagi.</p>
        <button type="button" onClick={retry} className={SECONDARY_BTN}>
          Coba lagi
        </button>
      </div>
    </div>
  );
}
