import {
  getUtcDateString,
  isCheckInDue,
} from "@/components/dashboard/check-in/check-in-utils";
import type {
  CheckInBaseline,
  CheckInFactor,
} from "@/components/dashboard/check-in/types";
import { createClient } from "@/lib/supabase/server";
import type { CheckInFrequency } from "@/lib/user-preferences";

export async function getCheckInPageData(mode?: string) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from("profiles")
    .select("check_in_frequency")
    .eq("id", user.id)
    .maybeSingle();
  if (profileError) throw profileError;
  const checkInFrequency: CheckInFrequency = profile?.check_in_frequency === "daily" ? "daily" : "weekly";
  const checkInNotePrefix = checkInFrequency === "daily" ? "Daily check-in:" : "Weekly check-in:";

  const { data: assessment, error: assessmentError } = await supabase
    .from("footprint_assessments")
    .select("id, assessment_date")
    .eq("user_id", user.id)
    .order("assessment_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (assessmentError) throw assessmentError;
  if (!assessment) return { hasAssessment: false as const };

  const [itemsResponse, factorsResponse, lastCheckInResponse] = await Promise.all([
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
      .like("notes", `${checkInNotePrefix}%`)
      .order("log_date", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (lastCheckInResponse.error) throw lastCheckInResponse.error;

  const lastCheckIn = lastCheckInResponse.data;
  const today = getUtcDateString();
  const isEditingSavedCheckIn = mode === "edit" && Boolean(lastCheckIn);
  const lastCheckInIsDue = isCheckInDue(
    lastCheckIn?.log_date ?? assessment.assessment_date,
    checkInFrequency,
  );
  const logDate = lastCheckIn && (isEditingSavedCheckIn || !lastCheckInIsDue)
    ? lastCheckIn.log_date
    : today;
  const isPreviousPeriodCheckIn = isEditingSavedCheckIn && lastCheckInIsDue;

  const { data: existingLogs, error: existingLogsError } = await supabase
    .from("activity_logs")
    .select("category, emission_factor_id, amount, notes")
    .eq("user_id", user.id)
    .eq("log_date", logDate)
    .like("notes", `${checkInNotePrefix}%`);
  if (existingLogsError) throw existingLogsError;

  const existingSelections = Object.fromEntries((existingLogs ?? []).map((log) => [
    log.category,
    {
      choiceId: log.notes?.replace(/^(Daily|Weekly) check-in:\s*/, "") ?? "custom",
      emissionFactorId: log.emission_factor_id,
      amount: String(log.amount),
    },
  ]));

  const baselineItems: CheckInBaseline[] = (itemsResponse.data ?? []).map((item) => ({
    category: item.category as CheckInBaseline["category"],
    label: item.label,
    emissionFactorId: item.emission_factor_id,
    factorName: item.factor_name,
    weeklyAmount: Number(item.amount),
    unit: item.unit,
    factorKgCo2e: Number(item.factor_kg_co2e),
  }));
  const emissionFactors: CheckInFactor[] = (factorsResponse.data ?? []).map((factor) => ({
    id: factor.id,
    category: factor.category as CheckInFactor["category"],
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
    isPreviousPeriodCheckIn,
    logDate,
    checkInFrequency,
    loadError: itemsResponse.error?.message ?? factorsResponse.error?.message ?? null,
  };
}
