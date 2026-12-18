import NearbySessions from "./components/NearbySessions";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  // Statistik dan kalender dummy disembunyikan (D3) sampai ada data asli.
  return <NearbySessions />;
}
