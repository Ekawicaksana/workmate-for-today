"use client";
import { useEffect, useState } from "react";
import { formatJam } from "./waktu";

// Pengumuman ulang untuk tombol "Coba lagi" (D8).
// - Satu wadah role="alert" yang selalu ada di DOM (kosong dan tanpa kelas saat tidak ada pesan).
// - Isi baru dipasang ±150 ms setelah `tampil` jadi true atau `kunci` berganti, jadi pembaca
//   layar selalu melihat perubahan kosong → isi, juga kalau pesannya sama persis.
// - Tidak ada live region kedua untuk pesan yang sama.
const JEDA_MS = 150;

// classNameKosong: kelas saat kosong, mis. "-mt-3" untuk menetralkan gap di wadah flex.
export default function AlertUlang({ tampil, kunci = 0, className = "", classNameKosong, children }) {
  const [siap, setSiap] = useState(false);

  useEffect(() => {
    setSiap(false);
    if (!tampil) return undefined;
    const t = setTimeout(() => setSiap(true), JEDA_MS);
    return () => clearTimeout(t);
  }, [tampil, kunci]);

  const isi = tampil && siap;
  return (
    <div role="alert" className={isi ? className : classNameKosong}>
      {isi ? children : null}
    </div>
  );
}

// Baris kecil "Dicoba lagi pukul 09.41". Tidak dirender di percobaan pertama (jam = null).
export function CatatanCobaLagi({ jam, className = "mt-1 text-xs opacity-80" }) {
  if (!jam) return null;
  return <p className={className}>Dicoba lagi pukul {formatJam(jam)}</p>;
}
