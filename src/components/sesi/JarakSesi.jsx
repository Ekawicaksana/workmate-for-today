// Jarak ke sesi (D10). Tanpa "use client": aman di server maupun client component.

const angka = (n) => new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 }).format(n);

// { tampil, dibaca }: teks di layar dan teks untuk pembaca layar.
export function formatJarak(km) {
  if (typeof km !== "number" || Number.isNaN(km)) return null;
  if (km < 0.05) return { tampil: "< 50 m", dibaca: "kurang dari 50 meter" };
  if (km < 1) {
    // Dibulatkan ke 10 m; 0,995 km jadi 1000 m → tampil sebagai 1 km.
    const m = Math.round((km * 1000) / 10) * 10;
    if (m < 1000) return { tampil: `${m} m`, dibaca: `${m} meter` };
    return { tampil: "1 km", dibaca: "1 kilometer" };
  }
  const t = angka(km);
  return { tampil: `${t} km`, dibaca: `${t} kilometer` };
}

export default function JarakSesi({ km }) {
  const j = formatJarak(km);
  if (!j) return null;
  return (
    <>
      <span aria-hidden="true">{j.tampil}</span>
      <span className="sr-only">{j.dibaca}</span>
    </>
  );
}
