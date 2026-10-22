import type { Metadata } from "next";
import { redirect } from "next/navigation";
import WeeklyCheckInClient from "@/components/dashboard/check-in/weekly-check-in-client";
import { createClient } from "@/lib/supabase/server";
import { getUtcDateString, isWeeklyCheckInDue } from "@/components/dashboard/check-in/weekly-check-in-utils";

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
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard/check-in");
  }

  const { data: assessment } = await supabase
    .from("footprint_assessments")
    .select("id")
    .eq("user_id", user.id)
    .order("assessment_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (!assessment) {
    redirect("/dashboard/wizard");
  }

  const { data: items, error: itemsError } = await supabase
    .from("assessment_items")
    .select("category, label, emission_factor_id, factor_name, amount, unit, factor_kg_co2e")
    .eq("assessment_id", assessment.id)
    .order("category", { ascending: true });

  const { data: factorRows, error: factorsError } = await supabase
    .from("emission_factors")
    .select("id, category, name, unit, factor_kg_co2e")
    .order("category", { ascending: true })
    .order("name", { ascending: true });

  const { data: lastWeeklyLog } = await supabase
    .from("activity_logs")
    .select("log_date")
    .eq("user_id", user.id)
    .like("notes", "Weekly check-in:%")
    .order("log_date", { ascending: false })
    .limit(1)
    .maybeSingle();

  const today = getUtcDateString();
  const isEditingSavedCheckIn = mode === "edit" && Boolean(lastWeeklyLog);
  const lastCheckInIsDue = isWeeklyCheckInDue(lastWeeklyLog?.log_date ?? null);
  const logDate = lastWeeklyLog && (isEditingSavedCheckIn || !lastCheckInIsDue)
    ? lastWeeklyLog.log_date
    : today;
  const isPreviousWeekCheckIn = isEditingSavedCheckIn && lastCheckInIsDue;
  const { data: existingLogs } = await supabase
    .from("activity_logs")
    .select("category, emission_factor_id, amount, notes")
    .eq("user_id", user.id)
    .eq("log_date", logDate)
    .like("notes", "Weekly check-in:%");

  const existingSelections = Object.fromEntries((existingLogs ?? []).map((log) => [
    log.category,
    {
      choiceId: log.notes?.replace(/^Weekly check-in:\s*/, "") ?? "custom",
      emissionFactorId: log.emission_factor_id,
      amount: String(log.amount),
    },
  ]));

  const baselineItems = (items ?? []).map((item) => ({
    category: item.category,
    label: item.label,
    emissionFactorId: item.emission_factor_id,
    factorName: item.factor_name,
    weeklyAmount: Number(item.amount),
    unit: item.unit,
    factorKgCo2e: Number(item.factor_kg_co2e),
  }));
  const emissionFactors = (factorRows ?? []).map((factor) => ({
    id: factor.id,
    category: factor.category,
    name: factor.name,
    unit: factor.unit,
    factorKgCo2e: Number(factor.factor_kg_co2e),
  }));

  const hasExistingCheckIn = Object.keys(existingSelections).length > 0;

  return (
    <main className="min-w-0 animation-fade-in">
      <WeeklyCheckInClient
        baselineItems={baselineItems}
        emissionFactors={emissionFactors}
        existingSelections={existingSelections}
        hasExistingCheckIn={hasExistingCheckIn}
        isPreviousWeekCheckIn={isPreviousWeekCheckIn}
        logDate={logDate}
        loadError={itemsError?.message ?? factorsError?.message ?? null}
      />
    </main>
  );
}
