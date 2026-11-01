import type { Metadata } from "next";
import { redirect } from "next/navigation";
import StatsPageContent from "@/components/dashboard/progress/stats-page";
import { getStatsPageData } from "@/services/dashboard/stats-service";

export const metadata: Metadata = {
  title: "Your progress — Carbon Footprint Tracker",
  description: "Explore your carbon footprint trends, tracked days, and progress over time.",
};

export default async function StatsPage() {
  const data = await getStatsPageData();
  if (!data) {
    redirect("/login?next=/dashboard/stats");
  }
  if (data.baselineTotalKgCo2e === null) {
    redirect("/dashboard/");
  }

  return <StatsPageContent data={data} />;
}
