# Workmate for Today

Web app untuk mencari dan membuat sesi kerja bareng (WFC/WFA) di sekitar kamu.
Dibangun dengan Next.js 15 (App Router), NextAuth, Prisma, dan SQLite.

## Setup lokal

1. Install dependency:

   ```bash
   npm install
   ```

2. Salin file environment lalu isi nilainya:

   ```bash
   cp .env.example .env
   ```

   - `DATABASE_URL`: biarkan `file:./dev.db` untuk SQLite lokal.
   - `NEXTAUTH_URL`: `http://localhost:3000` saat development.
   - `NEXTAUTH_SECRET`: string acak, mis. hasil `openssl rand -base64 32`.
   - `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`: dari Google Cloud Console
     (redirect URI `http://localhost:3000/api/auth/callback/google`).

3. Buat database dari migrasi:

   ```bash
   npx prisma migrate dev
   ```

4. Jalankan server development:

   ```bash
   npm run dev
   ```

   Buka [http://localhost:3000](http://localhost:3000).

## Perintah lain

| Perintah | Fungsi |
|---|---|
| `npm run lint` | Cek kode dengan ESLint |
| `npm run build` | Build produksi |
| `npx prisma studio` | Lihat isi database |

## Struktur singkat

- `src/app/` — halaman dan API route (App Router)
- `src/lib/db.js` — satu-satunya instance `PrismaClient`
- `src/lib/auth.js` — konfigurasi NextAuth (`authOptions`) dan `getCurrentUser()`
- `src/middleware.js` — proteksi halaman yang butuh login
- `prisma/` — skema dan migrasi (file database `*.db` tidak di-commit)
