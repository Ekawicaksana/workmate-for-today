"use client";
import { startTransition, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AlertUlang, { CatatanCobaLagi } from "@/components/sesi/AlertUlang";
import { H1, SECONDARY_BTN, WRAPPER } from "./components/classes";

// Jam "Coba lagi" terakhir. Komponen error dipasang ulang tiap kali gagal lagi,
// jadi disimpan di luar komponen (D8: baris "Dicoba lagi pukul …").
let jamCobaTerakhir = null;

// S3: query riwayat gagal. Pesan teknis tidak ditampilkan.
export default function HistoryError({ error, reset }) {
  const router = useRouter();
  const [jam] = useState(() => jamCobaTerakhir);

  useEffect(() => {
    console.error("Riwayat sesi gagal dimuat:", error?.digest || error?.message);
  }, [error]);

  // Server component perlu dirender ulang, jadi refresh lalu reset.
  const retry = () => {
    jamCobaTerakhir = new Date();
    startTransition(() => {
      router.refresh();
      reset();
    });
  };

  // Wadah role="alert" dipasang kosong dulu lalu diisi (AlertUlang), jadi pesan yang sama
  // tetap diumumkan ulang setelah Coba lagi.
  return (
    <div className={WRAPPER}>
      <h1 className={H1}>Riwayat Sesi</h1>
      <AlertUlang
        tampil
        className="flex flex-col items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800"
      >
        <div>
          <p>Riwayat sesi gagal dimuat. Periksa koneksi lalu coba lagi.</p>
          <CatatanCobaLagi jam={jam} />
        </div>
        <button type="button" onClick={retry} className={SECONDARY_BTN}>
          Coba lagi
        </button>
      </AlertUlang>
    </div>
  );
}
