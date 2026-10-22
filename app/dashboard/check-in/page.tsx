import type { Metadata } from "next";
import { redirect } from "next/navigation";
import WeeklyCheckInClient from "@/components/dashboard/check-in/weekly-check-in-client";
import { getWeeklyCheckInPageData } from "@/services/dashboard/check-in-service";

export const metadata: Metadata = {
  title: "Weekly Check-in — Carbon Footprint Tracker",
  description: "Record this week's activity against your typical footprint.",
};

export default async function WeeklyCheckInPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  const { mode } = await searchParams;
  const checkInData = await getWeeklyCheckInPageData(mode);
  if (!checkInData) {
    redirect("/login?next=/dashboard/check-in");
  }
  if (!checkInData.hasAssessment) {
    redirect("/dashboard/wizard");
  }

  return (
    <main className="min-w-0 animation-fade-in">
      <WeeklyCheckInClient
        baselineItems={checkInData.baselineItems}
        emissionFactors={checkInData.emissionFactors}
        existingSelections={checkInData.existingSelections}
        hasExistingCheckIn={checkInData.hasExistingCheckIn}
        isPreviousWeekCheckIn={checkInData.isPreviousWeekCheckIn}
        logDate={checkInData.logDate}
        loadError={checkInData.loadError}
      />
    </main>
  );
}
