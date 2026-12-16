import Stats from "./components/Stats";
import NearbySessions from "./components/NearbySessions";
import UserCalendar from "./components/Calendar";
import { getCurrentUser } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return (
    <div className="w-full">
      <NearbySessions />
      <Stats />
      <UserCalendar />
    </div>
  );
}
