import { redirect } from "next/navigation";
import DashboardClient from "@/components/dashboard/dashboard-client";
import { getDashboardData } from "@/services/dashboard/dashboard-service";

export const metadata = {
  title: "Dashboard — Carbon Footprint Tracker",
};

export default async function DashboardPage() {
  const dashboardData = await getDashboardData();
  if (!dashboardData) {
    redirect("/login");
  }

  return <DashboardClient {...dashboardData} />;
}
