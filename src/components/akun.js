// Kelas dan helper bersama halaman Masuk / Daftar (D6).

export const LINK =
  "inline-flex min-h-11 items-center font-semibold text-sky-700 underline underline-offset-2 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500";
export const SUCCESS_BOX = "block rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800";
export const ERROR_BOX = "rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800";

// Bawa callbackUrl apa adanya sebagai parameter. Halaman Masuk yang memvalidasinya
// (safeCallbackUrl) sebelum dipakai untuk pindah halaman.
export function withCallback(path, callbackUrl, extra = {}) {
  const q = new URLSearchParams(extra);
  if (callbackUrl) q.set("callbackUrl", callbackUrl);
  const s = q.toString();
  return s ? `${path}?${s}` : path;
}
