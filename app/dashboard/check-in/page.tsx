import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ActivityTracker from "@/components/dashboard/activities/activity-tracker";
import { getActivityPageData } from "@/services/dashboard/activity-service";

export const metadata: Metadata = {
  title: "Activities — Carbon Footprint Tracker",
  description: "Record and manage your daily activities and estimated emissions.",
};

export default async function CheckInPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  const activityData = await getActivityPageData(date);
  if (!activityData) {
    redirect("/login?next=/dashboard/check-in");
  }

  return (
    <main className="min-w-0 animation-fade-in">
      <ActivityTracker key={activityData.date} {...activityData} />
    </main>
  );
}
