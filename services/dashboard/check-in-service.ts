import {
  getUtcDateString,
  isWeeklyCheckInDue,
} from "@/components/dashboard/check-in/weekly-check-in-utils";
import type {
  WeeklyCheckInBaseline,
  WeeklyCheckInFactor,
} from "@/components/dashboard/check-in/types";
import { createClient } from "@/lib/supabase/server";

export async function getWeeklyCheckInPageData(mode?: string) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const { data: assessment, error: assessmentError } = await supabase
    .from("footprint_assessments")
    .select("id")
    .eq("user_id", user.id)
    .order("assessment_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (assessmentError) throw assessmentError;
  if (!assessment) return { hasAssessment: false as const };

  const [itemsResponse, factorsResponse, lastWeeklyLogResponse] = await Promise.all([
    supabase
      .from("assessment_items")
      .select("category, label, emission_factor_id, factor_name, amount, unit, factor_kg_co2e")
      .eq("assessment_id", assessment.id)
      .order("category", { ascending: true }),
    supabase
      .from("emission_factors")
      .select("id, category, name, unit, factor_kg_co2e")
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("activity_logs")
      .select("log_date")
      .eq("user_id", user.id)
      .like("notes", "Weekly check-in:%")
      .order("log_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (lastWeeklyLogResponse.error) throw lastWeeklyLogResponse.error;

  const lastWeeklyLog = lastWeeklyLogResponse.data;
  const today = getUtcDateString();
  const isEditingSavedCheckIn = mode === "edit" && Boolean(lastWeeklyLog);
  const lastCheckInIsDue = isWeeklyCheckInDue(lastWeeklyLog?.log_date ?? null);
  const logDate = lastWeeklyLog && (isEditingSavedCheckIn || !lastCheckInIsDue)
    ? lastWeeklyLog.log_date
    : today;
  const isPreviousWeekCheckIn = isEditingSavedCheckIn && lastCheckInIsDue;

  const { data: existingLogs, error: existingLogsError } = await supabase
    .from("activity_logs")
    .select("category, emission_factor_id, amount, notes")
    .eq("user_id", user.id)
    .eq("log_date", logDate)
    .like("notes", "Weekly check-in:%");
  if (existingLogsError) throw existingLogsError;

  const existingSelections = Object.fromEntries((existingLogs ?? []).map((log) => [
    log.category,
    {
      choiceId: log.notes?.replace(/^Weekly check-in:\s*/, "") ?? "custom",
      emissionFactorId: log.emission_factor_id,
      amount: String(log.amount),
    },
  ]));

  const baselineItems: WeeklyCheckInBaseline[] = (itemsResponse.data ?? []).map((item) => ({
    category: item.category as WeeklyCheckInBaseline["category"],
    label: item.label,
    emissionFactorId: item.emission_factor_id,
    factorName: item.factor_name,
    weeklyAmount: Number(item.amount),
    unit: item.unit,
    factorKgCo2e: Number(item.factor_kg_co2e),
  }));
  const emissionFactors: WeeklyCheckInFactor[] = (factorsResponse.data ?? []).map((factor) => ({
    id: factor.id,
    category: factor.category as WeeklyCheckInFactor["category"],
    name: factor.name,
    unit: factor.unit,
    factorKgCo2e: Number(factor.factor_kg_co2e),
  }));

  return {
    hasAssessment: true as const,
    baselineItems,
    emissionFactors,
    existingSelections,
    hasExistingCheckIn: Object.keys(existingSelections).length > 0,
    isPreviousWeekCheckIn,
    logDate,
    loadError: itemsResponse.error?.message ?? factorsResponse.error?.message ?? null,
  };
}
