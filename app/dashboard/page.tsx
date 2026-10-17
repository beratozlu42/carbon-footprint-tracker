import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "@/components/dashboard/dashboard-client";
import { isWeeklyCheckInDue } from "@/components/dashboard/check-in/weekly-check-in-utils";

export const metadata = {
  title: "Dashboard — Carbon Footprint Tracker",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  let profile: {
    display_name: string | null;
    yearly_goal_kg_co2e: number | null;
  } | null = null;
  try {
    const res = await supabase
      .from("profiles")
      .select("display_name, yearly_goal_kg_co2e")
      .eq("id", user.id)
      .maybeSingle();
    profile = res.data;
  } catch {
    profile = null;
  }

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(yyyy, today.getMonth() + 1, 0).getDate();
  const monthStart = `${yyyy}-${mm}-01`;
  const monthEnd = `${yyyy}-${mm}-${String(lastDay).padStart(2, "0")}`;

  let logs: Array<{
    log_date: string;
    category: string;
    emissions_kg_co2e: number;
    label: string;
  }> = [];
  try {
    const res = await supabase
      .from("activity_logs")
      .select("log_date, category, emissions_kg_co2e, label")
      .gte("log_date", monthStart)
      .lte("log_date", monthEnd)
      .order("log_date", { ascending: false })
      .limit(100);
    logs = (res.data ?? []) as typeof logs;
  } catch {
    logs = [];
  }

  const { data: assessment } = await supabase
    .from("footprint_assessments")
    .select("id, total_footprint_kg_co2e, assessment_date")
    .eq("user_id", user.id)
    .order("assessment_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const { data: assessmentItems } = assessment
    ? await supabase
        .from("assessment_items")
        .select("category, emissions_kg_co2e")
        .eq("assessment_id", assessment.id)
    : { data: [] };

  const { data: lastWeeklyCheckIn } = await supabase
    .from("activity_logs")
    .select("log_date")
    .eq("user_id", user.id)
    .like("notes", "Weekly check-in:%")
    .order("log_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  const assessmentByCategory = new Map<string, number>();
  for (const item of assessmentItems ?? []) {
    assessmentByCategory.set(
      item.category,
      (assessmentByCategory.get(item.category) ?? 0) + Number(item.emissions_kg_co2e || 0),
    );
  }

  const byCategory = new Map<string, number>();
  let monthTotal = 0;
  for (const row of logs) {
    monthTotal += Number(row.emissions_kg_co2e) || 0;
    byCategory.set(
      row.category,
      (byCategory.get(row.category) ?? 0) +
        (Number(row.emissions_kg_co2e) || 0),
    );
  }

  return (
    <DashboardClient
      displayName={
        profile?.display_name ?? user.email?.split("@")[0] ?? "you"
      }
      yearlyGoalKgCo2e={profile?.yearly_goal_kg_co2e ?? null}
      monthTotalKgCo2e={Number(monthTotal.toFixed(2))}
      assessmentTotalKgCo2e={assessment ? Number(assessment.total_footprint_kg_co2e) : null}
      assessmentDate={assessment?.assessment_date ?? null}
      byCategory={Object.fromEntries(byCategory)}
      assessmentByCategory={Object.fromEntries(assessmentByCategory)}
      recentLogs={logs.slice(0, 8)}
      wizardCompleted={Boolean(assessment)}
      hasWeeklyCheckIn={Boolean(lastWeeklyCheckIn)}
      weeklyCheckInDue={isWeeklyCheckInDue(lastWeeklyCheckIn?.log_date ?? assessment?.assessment_date ?? null)}
    />
  );
}
