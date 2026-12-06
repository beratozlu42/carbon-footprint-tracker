import type { ActivityRow, CategoryMap, DashboardProps } from "@/components/dashboard/types";
import { createClient } from "@/lib/supabase/server";
import type { FocusCategory } from "@/lib/user-preferences";
import {
  getHomeEnergyForDate,
  HOME_ENERGY_ENTRY_COLUMNS,
  toHomeEnergyEntry,
} from "@/lib/carbon/home-energy";

export async function getDashboardData(): Promise<DashboardProps | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;

  if (!user) {
    return null;
  }

  const profileResponse = await supabase
    .from("profiles")
    .select("display_name, yearly_goal_kg_co2e, focus_categories")
    .eq("id", user.id)
    .maybeSingle();
  if (profileResponse.error) throw profileResponse.error;
  const focusCategories: FocusCategory[] = Array.isArray(profileResponse.data?.focus_categories)
    ? profileResponse.data.focus_categories.filter((category): category is FocusCategory =>
      ["transport", "energy", "food", "travel", "shopping"].includes(category),
    )
    : [];
  const today = new Date();
  const yyyy = today.getUTCFullYear();
  const mm = String(today.getUTCMonth() + 1).padStart(2, "0");
  const lastDay = new Date(Date.UTC(yyyy, today.getUTCMonth() + 1, 0)).getUTCDate();
  const monthStart = `${yyyy}-${mm}-01`;
  const monthEnd = `${yyyy}-${mm}-${String(lastDay).padStart(2, "0")}`;
  const todayString = today.toISOString().slice(0, 10);

  const [logsResponse, homeEnergyResponse] = await Promise.all([
    supabase
      .from("activity_logs")
      .select("log_date, category, emissions_kg_co2e, label")
      .eq("user_id", user.id)
      .gte("log_date", monthStart)
      .lte("log_date", monthEnd)
      .order("log_date", { ascending: false })
      .limit(100),
    supabase
      .from("home_energy_entries")
      .select(HOME_ENERGY_ENTRY_COLUMNS)
      .eq("user_id", user.id)
      .lte("period_start", monthEnd),
  ]);
  if (logsResponse.error) throw logsResponse.error;
  if (homeEnergyResponse.error) throw homeEnergyResponse.error;

  const assessmentResponse = await supabase
    .from("footprint_assessments")
    .select("id, total_footprint_kg_co2e, assessment_date")
    .eq("user_id", user.id)
    .order("assessment_date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (assessmentResponse.error) throw assessmentResponse.error;

  const assessment = assessmentResponse.data;
  const assessmentItemsResponse = assessment
    ? await supabase
        .from("assessment_items")
        .select("category, emissions_kg_co2e")
        .eq("assessment_id", assessment.id)
    : { data: [], error: null };
  if (assessmentItemsResponse.error) throw assessmentItemsResponse.error;

  const assessmentByCategory: CategoryMap = {};
  for (const item of assessmentItemsResponse.data ?? []) {
    assessmentByCategory[item.category] =
      (assessmentByCategory[item.category] ?? 0) +
      Number(item.emissions_kg_co2e || 0);
  }

  const byCategory: CategoryMap = {};
  let monthTotal = 0;
  const logs = (logsResponse.data ?? []) as ActivityRow[];
  const homeEnergyEntries = (homeEnergyResponse.data ?? []).map(toHomeEnergyEntry);
  const homeEnergyByDate = new Map<string, number>();
  const endDate = todayString < monthEnd ? todayString : monthEnd;
  const date = new Date(`${monthStart}T00:00:00.000Z`);
  while (date.toISOString().slice(0, 10) <= endDate) {
    const dateString = date.toISOString().slice(0, 10);
    const energyForDate = getHomeEnergyForDate(homeEnergyEntries, dateString);
    if (energyForDate) homeEnergyByDate.set(dateString, energyForDate.emissionsKgCo2e);
    date.setUTCDate(date.getUTCDate() + 1);
  }

  for (const row of logs) {
    if (row.category === "energy" && homeEnergyByDate.has(row.log_date)) continue;
    const emissions = Number(row.emissions_kg_co2e) || 0;
    monthTotal += emissions;
    byCategory[row.category] = (byCategory[row.category] ?? 0) + emissions;
  }
  for (const emissions of homeEnergyByDate.values()) {
    monthTotal += emissions;
    byCategory.energy = (byCategory.energy ?? 0) + emissions;
  }

  return {
    displayName: profileResponse.data?.display_name ?? user.email?.split("@")[0] ?? "you",
    yearlyGoalKgCo2e: profileResponse.data?.yearly_goal_kg_co2e ?? null,
    monthTotalKgCo2e: Number(monthTotal.toFixed(2)),
    assessmentTotalKgCo2e: assessment
      ? Number(assessment.total_footprint_kg_co2e)
      : null,
    assessmentDate: assessment?.assessment_date ?? null,
    byCategory,
    assessmentByCategory,
    recentLogs: [
      ...logs.filter((log) => !(log.category === "energy" && homeEnergyByDate.has(log.log_date))),
      ...(homeEnergyByDate.has(todayString)
        ? [{
            log_date: todayString,
            category: "energy",
            emissions_kg_co2e: homeEnergyByDate.get(todayString) ?? 0,
            label: "Home Energy estimate",
          }]
        : []),
    ].sort((first, second) => second.log_date.localeCompare(first.log_date)).slice(0, 8),
    wizardCompleted: Boolean(assessment),
    focusCategories,
  };
}

export async function getDashboardLayoutData() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const [profileResponse, assessmentResponse] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, avatar_url")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("footprint_assessments")
      .select("id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle(),
  ]);
  if (profileResponse.error) throw profileResponse.error;
  if (assessmentResponse.error) throw assessmentResponse.error;

  return {
    user: { id: user.id, email: user.email ?? "" },
    displayName: profileResponse.data?.display_name ?? user.email?.split("@")[0] ?? "you",
    avatarUrl: profileResponse.data?.avatar_url ?? null,
    wizardCompleted: Boolean(assessmentResponse.data),
  };
}
