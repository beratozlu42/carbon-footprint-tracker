import type { Metadata } from "next";
import { redirect } from "next/navigation";
import HabitManager from "@/components/dashboard/activities/habit-manager";
import { getHabitPageData } from "@/services/dashboard/habit-service";

export const metadata: Metadata = {
  title: "Recurring habits — Carbon Footprint Tracker",
  description: "Manage your routine activities and estimates.",
};

export default async function HabitsPage() {
  const data = await getHabitPageData();
  if (!data) redirect("/login?next=/dashboard/habits");

  return (
    <main className="min-w-0 animation-fade-in">
      <HabitManager {...data} />
    </main>
  );
}
