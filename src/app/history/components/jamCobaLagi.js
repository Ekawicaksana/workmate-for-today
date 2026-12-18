"use client";
import { useEffect } from "react";

// Jam "Coba lagi" terakhir di riwayat (D8). Komponen error dipasang ulang tiap kali gagal lagi,
// jadi disimpan di luar komponen. Dikosongkan lagi begitu riwayat berhasil dimuat (R7), supaya
// kegagalan di kunjungan berikutnya tidak menampilkan jam lama di percobaan pertama.
let jamCobaTerakhir = null;

export const ambilJamCoba = () => jamCobaTerakhir;
export const simpanJamCoba = (jam) => {
  jamCobaTerakhir = jam;
};

export function ResetJamCoba() {
  useEffect(() => {
    jamCobaTerakhir = null;
  }, []);
  return null;
}
