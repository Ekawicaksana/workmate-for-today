import Header from "./components/Header.jsx";

// Tanpa frame 1100×900 dan sidebar (D2): konten mengalir di .container seperti halaman lain.
export default function DashboardLayout({ children }) {
  return (
    <div className="flex flex-col gap-6">
      <Header />
      <main className="min-w-0">{children}</main>
    </div>
  );
}
