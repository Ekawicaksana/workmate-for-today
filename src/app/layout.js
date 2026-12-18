import "./globals.css";
import { getServerSession } from "next-auth";
import ClientLayout from "./ClientLayout";
import { authOptions } from "@/lib/auth";

export const metadata = { title: "Workmate for Today" };

export default async function RootLayout({ children }) {
  // Sesi awal dari server (D5, B10-1): render pertama Navbar sudah tahu login/tidak,
  // jadi tidak ada fase kosong yang membuat tinggi Navbar melompat.
  const session = await getServerSession(authOptions);
  return (
    <html lang="id">
      <body>
        <ClientLayout session={session}>{children}</ClientLayout>
      </body>
    </html>
  );
}
