import { getUtcDateString } from "@/components/dashboard/check-in/check-in-utils";
import type { ActivityRow, CategoryMap } from "@/components/dashboard/types";
import { getFootprintBenchmark, type FootprintBenchmark } from "@/lib/carbon/footprint-benchmarks";
import { habitOccursOnDate, type HabitFrequency } from "@/lib/carbon/habits";
import {
  getRecommendations,
  type Recommendation,
  type RecommendationActivityMap,
} from "@/lib/carbon/recommendations";
import { getPreviousPeriodChangePct } from "@/lib/carbon/stats";
import {
  getHomeEnergyForDate,
  HOME_ENERGY_ENTRY_COLUMNS,
  toHomeEnergyEntry,
} from "@/lib/carbon/home-energy";
import { createClient } from "@/lib/supabase/server";

export type StatsWeek = {
  startDate: string;
  label: string;
  totalKgCo2e: number | null;
  manualKgCo2e: number;
  routineKgCo2e: number;
  trackedDays: number;
  trackedDates: string[];
  hasWeeklyEntry: boolean;
  usedWeeklyLegacy: boolean;
};

export type StatsCategoryTrendWeek = {
  startDate: string;
  label: string;
  categories: CategoryMap;
};

export type StatsPageData = {
  displayName: string;
  weeks: StatsWeek[];
  categoryTrendWeeks: StatsCategoryTrendWeek[];
  totalKgCo2e: number;
  manualTotalKgCo2e: number;
  routineTotalKgCo2e: number;
  trackedDayCount: number;
  hasMissingRoutineFactors: boolean;
  previousPeriodChangePct: number | null;
  baselineTotalKgCo2e: number | null;
  footprintBenchmark: FootprintBenchmark;
  baselineByCategory: CategoryMap;
  latestWeekByCategory: CategoryMap;
  recommendations: Recommendation[];
  recentLogs: ActivityRow[];
};

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_COUNT = 12;

type StatsActivityRow = ActivityRow & {
  notes: string | null;
  habit_id: string | null;
  emissions_kg_co2e: number | string;
};

type WeeklyLegacyTotals = {
  total: number;
  categories: CategoryMap;
  activityEmissionsByCategory: RecommendationActivityMap;
};

function dateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function mondayOf(date: Date): Date {
  const monday = new Date(date);
  monday.setUTCDate(monday.getUTCDate() - ((monday.getUTCDay() + 6) % 7));
  return monday;
}

function weekLabel(date: Date): string {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
}

function addToCategoryMap(map: Map<string, CategoryMap>, key: string, category: string, amount: number) {
  const categories = map.get(key) ?? {};
  categories[category] = (categories[category] ?? 0) + amount;
  map.set(key, categories);
}

function addActivityToMap(
  map: RecommendationActivityMap,
  category: string,
  label: string,
  amount: number,
) {
  const activities = map[category] ?? {};
  activities[label] = (activities[label] ?? 0) + amount;
  map[category] = activities;
}

function addActivityByDate(
  map: Map<string, RecommendationActivityMap>,
  date: string,
  category: string,
  label: string,
  amount: number,
) {
  const activities = map.get(date) ?? {};
  addActivityToMap(activities, category, label, amount);
  map.set(date, activities);
}

function addActivityTotals(
  target: RecommendationActivityMap,
  source: RecommendationActivityMap,
) {
  for (const [category, activities] of Object.entries(source)) {
    for (const [label, amount] of Object.entries(activities)) {
      addActivityToMap(target, category, label, amount);
    }
  }
}

function sumForDates(values: Map<string, number>, dates: string[]): number {
  return dates.reduce((sum, date) => sum + (values.get(date) ?? 0), 0);
}

function addCategoryTotals(target: CategoryMap, source: CategoryMap): void {
  for (const [category, amount] of Object.entries(source)) {
    target[category] = (target[category] ?? 0) + amount;
  }
}

export async function getStatsPageData(): Promise<StatsPageData | null> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const todayString = getUtcDateString();
  const today = new Date(`${todayString}T00:00:00.000Z`);
  const currentMonday = mondayOf(today);
  const firstWeek = new Date(currentMonday.getTime() - (WEEK_COUNT - 1) * 7 * DAY_MS);
  const firstWeekDate = dateString(firstWeek);
  const [profileResponse, assessmentResponse] = await Promise.all([
    supabase
      .from("profiles")
      .select("display_name, country, recommendation_style, focus_categories")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("footprint_assessments")
      .select("id, total_footprint_kg_co2e")
      .eq("user_id", user.id)
      .order("assessment_date", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);
  if (profileResponse.error) throw profileResponse.error;
  if (assessmentResponse.error) throw assessmentResponse.error;

  const [logsResponse, assessmentItemsResponse, habitsResponse, homeEnergyResponse] = await Promise.all([
    supabase
      .from("activity_logs")
      .select("log_date, category, emissions_kg_co2e, label, notes, habit_id")
      .eq("user_id", user.id)
      .gte("log_date", firstWeekDate)
      .lte("log_date", todayString)
      .order("log_date", { ascending: false }),
    assessmentResponse.data
      ? supabase
          .from("assessment_items")
          .select("category, emissions_kg_co2e")
          .eq("assessment_id", assessmentResponse.data.id)
      : Promise.resolve({ data: [], error: null }),
    supabase
      .from("habits")
      .select("id, category, label, factor_name, amount, frequency, active_days, effective_from, effective_to, factor_kg_co2e")
      .eq("user_id", user.id)
      .lte("effective_from", todayString)
      .or(`effective_to.is.null,effective_to.gte.${firstWeekDate}`),
    supabase
      .from("home_energy_entries")
      .select(HOME_ENERGY_ENTRY_COLUMNS)
      .eq("user_id", user.id)
      .lte("period_start", todayString),
  ]);
  if (logsResponse.error) throw logsResponse.error;
  if (assessmentItemsResponse.error) throw assessmentItemsResponse.error;
  if (habitsResponse.error) throw habitsResponse.error;
  if (homeEnergyResponse.error) throw homeEnergyResponse.error;

  const weeks = Array.from({ length: WEEK_COUNT }, (_, index) => {
    const start = new Date(firstWeek.getTime() + index * 7 * DAY_MS);
    return {
      startDate: dateString(start),
      label: weekLabel(start),
      totalKgCo2e: null as number | null,
      manualKgCo2e: 0,
      routineKgCo2e: 0,
      trackedDays: 0,
      trackedDates: [] as string[],
      hasWeeklyEntry: false,
      usedWeeklyLegacy: false,
    };
  });
  const dailyManualTotals = new Map<string, number>();
  const dailyManualCategories = new Map<string, CategoryMap>();
  const dailyManualActivities = new Map<string, RecommendationActivityMap>();
  const weeklyLegacyTotals = new Map<string, WeeklyLegacyTotals>();
  const homeEnergyTotals = new Map<string, number>();
  const routineAdjustmentLogs = new Map<string, StatsActivityRow>();
  const trackedDatesByWeek = new Map<string, Set<string>>();
  const explicitActivityDates = new Set<string>();
  const logs = (logsResponse.data ?? []) as StatsActivityRow[];
  const homeEnergyEntries = (homeEnergyResponse.data ?? []).map(toHomeEnergyEntry);
  const dateCount = Math.floor((today.getTime() - firstWeek.getTime()) / DAY_MS) + 1;
  const allDates = Array.from({ length: dateCount }, (_, index) => {
    const date = new Date(firstWeek.getTime() + index * DAY_MS);
    return dateString(date);
  });
  const homeEnergyByDate = new Map<string, number>();
  for (const date of allDates) {
    const energyForDate = getHomeEnergyForDate(homeEnergyEntries, date);
    if (energyForDate) homeEnergyByDate.set(date, energyForDate.emissionsKgCo2e);
  }

  for (const log of logs) {
    const amount = Number(log.emissions_kg_co2e) || 0;
    const weekStart = dateString(mondayOf(new Date(`${log.log_date}T00:00:00.000Z`)));
    const trackedDates = trackedDatesByWeek.get(weekStart) ?? new Set<string>();
    trackedDates.add(log.log_date);
    trackedDatesByWeek.set(weekStart, trackedDates);

    if (log.notes?.startsWith("Weekly check-in:")) {
      if (log.category === "energy" && homeEnergyByDate.has(log.log_date)) continue;
      const current = weeklyLegacyTotals.get(weekStart) ?? {
        total: 0,
        categories: {},
        activityEmissionsByCategory: {},
      };
      current.total += amount;
      current.categories[log.category] = (current.categories[log.category] ?? 0) + amount;
      addActivityToMap(current.activityEmissionsByCategory, log.category, log.label, amount);
      weeklyLegacyTotals.set(weekStart, current);
      continue;
    }

    explicitActivityDates.add(log.log_date);
    if (log.category === "energy" && homeEnergyByDate.has(log.log_date)) continue;
    if (log.habit_id) {
      routineAdjustmentLogs.set(`${log.habit_id}:${log.log_date}`, log);
      continue;
    }

    dailyManualTotals.set(log.log_date, (dailyManualTotals.get(log.log_date) ?? 0) + amount);
    addToCategoryMap(dailyManualCategories, log.log_date, log.category, amount);
    addActivityByDate(dailyManualActivities, log.log_date, log.category, log.label, amount);
  }

  const routineTotals = new Map<string, number>();
  const routineCategories = new Map<string, CategoryMap>();
  const routineActivities = new Map<string, RecommendationActivityMap>();
  let hasMissingRoutineFactors = false;
  for (const date of allDates) {
    for (const habit of habitsResponse.data ?? []) {
      if (
        habit.effective_from > date ||
        (habit.effective_to !== null && habit.effective_to < date) ||
        (habit.category === "energy" && homeEnergyByDate.has(date)) ||
        !habitOccursOnDate(habit.frequency as HabitFrequency, habit.active_days, date)
      ) {
        continue;
      }

      const adjustment = routineAdjustmentLogs.get(`${habit.id}:${date}`);
      let emissions: number;
      if (adjustment) {
        emissions = Number(adjustment.emissions_kg_co2e) || 0;
      } else if (habit.factor_kg_co2e === null) {
        hasMissingRoutineFactors = true;
        continue;
      } else {
        emissions = Number(habit.amount) * Number(habit.factor_kg_co2e);
      }

      routineTotals.set(date, (routineTotals.get(date) ?? 0) + emissions);
      addToCategoryMap(routineCategories, date, habit.category, emissions);
      const activityLabel = habit.factor_name ?? habit.label;
      addActivityByDate(routineActivities, date, habit.category, activityLabel, emissions);
    }

    const homeEnergy = homeEnergyByDate.get(date);
    if (homeEnergy !== undefined) {
      homeEnergyTotals.set(date, homeEnergy);
      routineTotals.set(date, (routineTotals.get(date) ?? 0) + homeEnergy);
      addToCategoryMap(routineCategories, date, "energy", homeEnergy);
      addActivityByDate(routineActivities, date, "energy", "Home Energy estimate", homeEnergy);
    }
  }

  for (const week of weeks) {
    const weekDates = Array.from({ length: 7 }, (_, day) => {
      const date = new Date(`${week.startDate}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() + day);
      return dateString(date);
    }).filter((date) => date <= todayString);
    const trackedDates = [...(trackedDatesByWeek.get(week.startDate) ?? [])].sort();
    const manualTotal = sumForDates(dailyManualTotals, weekDates);
    const routineTotal = sumForDates(routineTotals, weekDates);
    const homeEnergyTotal = sumForDates(homeEnergyTotals, weekDates);
    const legacy = weeklyLegacyTotals.get(week.startDate);
    const hasDailyEntries = trackedDates.some((date) => explicitActivityDates.has(date));

    week.trackedDates = trackedDates;
    week.trackedDays = trackedDates.length;
    week.hasWeeklyEntry = legacy !== undefined;
    if (hasDailyEntries) {
      week.manualKgCo2e = manualTotal;
      week.routineKgCo2e = routineTotal;
      week.totalKgCo2e = manualTotal + routineTotal;
    } else if (legacy) {
      week.manualKgCo2e = legacy.total;
      week.routineKgCo2e = homeEnergyTotal;
      week.totalKgCo2e = legacy.total + homeEnergyTotal;
      week.usedWeeklyLegacy = true;
    } else if (manualTotal > 0 || routineTotals.size > 0 && weekDates.some((date) => routineTotals.has(date))) {
      week.manualKgCo2e = manualTotal;
      week.routineKgCo2e = routineTotal;
      week.totalKgCo2e = manualTotal + routineTotal;
    }
  }

  const categoryTrendWeeks = weeks.map((week) => {
    const weekDates = Array.from({ length: 7 }, (_, day) => {
      const date = new Date(`${week.startDate}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() + day);
      return dateString(date);
    }).filter((date) => date <= todayString);
    const trackedDates = trackedDatesByWeek.get(week.startDate) ?? new Set<string>();
    const hasDailyEntries = [...trackedDates].some((date) => explicitActivityDates.has(date));
    const legacy = weeklyLegacyTotals.get(week.startDate);
    const categories: CategoryMap = {};

    if (hasDailyEntries || (!legacy && week.totalKgCo2e !== null)) {
      for (const date of weekDates) {
        addCategoryTotals(categories, dailyManualCategories.get(date) ?? {});
        addCategoryTotals(categories, routineCategories.get(date) ?? {});
      }
    } else if (legacy) {
      addCategoryTotals(categories, legacy.categories);
      for (const date of weekDates) {
        const homeEnergy = homeEnergyByDate.get(date);
        if (homeEnergy !== undefined) {
          categories.energy = (categories.energy ?? 0) + homeEnergy;
        }
      }
    }

    return { startDate: week.startDate, label: week.label, categories };
  });

  const baselineByCategory: CategoryMap = {};
  for (const item of assessmentItemsResponse.data ?? []) {
    baselineByCategory[item.category] =
      (baselineByCategory[item.category] ?? 0) + (Number(item.emissions_kg_co2e) || 0);
  }

  const latestLoggedWeek = [...weeks].reverse().find((week) => week.totalKgCo2e !== null);
  const latestWeekByCategory: CategoryMap = {};
  const latestWeekActivityEmissions: RecommendationActivityMap = {};
  let manualTotalKgCo2e = 0;
  let routineTotalKgCo2e = 0;
  for (const week of weeks) {
    manualTotalKgCo2e += week.manualKgCo2e;
    routineTotalKgCo2e += week.routineKgCo2e;
  }

  if (latestLoggedWeek) {
    const latestDates = Array.from({ length: 7 }, (_, day) => {
      const date = new Date(`${latestLoggedWeek.startDate}T00:00:00.000Z`);
      date.setUTCDate(date.getUTCDate() + day);
      return dateString(date);
    }).filter((date) => date <= todayString);
    const usesDailyEntries = latestLoggedWeek.trackedDates.some((date) =>
      explicitActivityDates.has(date),
    );

    if (usesDailyEntries || !weeklyLegacyTotals.has(latestLoggedWeek.startDate)) {
      for (const date of latestDates) {
        for (const [category, amount] of Object.entries(dailyManualCategories.get(date) ?? {})) {
          latestWeekByCategory[category] = (latestWeekByCategory[category] ?? 0) + amount;
        }
        addActivityTotals(latestWeekActivityEmissions, dailyManualActivities.get(date) ?? {});
        for (const [category, amount] of Object.entries(routineCategories.get(date) ?? {})) {
          latestWeekByCategory[category] = (latestWeekByCategory[category] ?? 0) + amount;
        }
        addActivityTotals(latestWeekActivityEmissions, routineActivities.get(date) ?? {});
      }
    } else {
      const legacy = weeklyLegacyTotals.get(latestLoggedWeek.startDate);
      Object.assign(latestWeekByCategory, legacy?.categories);
      addActivityTotals(latestWeekActivityEmissions, legacy?.activityEmissionsByCategory ?? {});
      for (const date of latestDates) {
        const emissions = homeEnergyByDate.get(date);
        if (emissions === undefined) continue;
        latestWeekByCategory.energy = (latestWeekByCategory.energy ?? 0) + emissions;
        addActivityToMap(latestWeekActivityEmissions, "energy", "Home Energy estimate", emissions);
      }
    }
  }

  const trackedDayCount = new Set(logs.map((log) => log.log_date)).size;
  const focusCategories = Array.isArray(profileResponse.data?.focus_categories)
    ? profileResponse.data.focus_categories.filter(
        (category): category is "transport" | "energy" | "food" | "travel" | "shopping" =>
          ["transport", "energy", "food", "travel", "shopping"].includes(category),
      )
    : [];
  const recommendations = getRecommendations({
    categoryTotals: latestWeekByCategory,
    activityEmissionsByCategory: latestWeekActivityEmissions,
    manualActivities: logs.map((log) => ({
      category: log.category,
      label: log.label,
      logDate: log.log_date,
      habitId: log.habit_id,
      notes: log.notes,
    })),
    habits: (habitsResponse.data ?? []).map((habit) => ({
      category: habit.category,
      label: habit.label,
      factorName: habit.factor_name,
      effectiveFrom: habit.effective_from,
      effectiveTo: habit.effective_to,
    })),
    focusCategories,
    style: profileResponse.data?.recommendation_style ?? null,
    today: todayString,
  });
  const previousPeriodChangePct = getPreviousPeriodChangePct(weeks);
  const totalKgCo2e = weeks.reduce((total, week) => total + (week.totalKgCo2e ?? 0), 0);

  return {
    displayName: profileResponse.data?.display_name ?? user.email?.split("@")[0] ?? "there",
    weeks,
    categoryTrendWeeks,
    totalKgCo2e: Number(totalKgCo2e.toFixed(2)),
    manualTotalKgCo2e: Number(manualTotalKgCo2e.toFixed(2)),
    routineTotalKgCo2e: Number(routineTotalKgCo2e.toFixed(2)),
    trackedDayCount,
    hasMissingRoutineFactors,
    previousPeriodChangePct,
    baselineTotalKgCo2e: assessmentResponse.data
      ? Number(assessmentResponse.data.total_footprint_kg_co2e)
      : null,
    footprintBenchmark: getFootprintBenchmark(profileResponse.data?.country),
    baselineByCategory,
    latestWeekByCategory,
    recommendations,
    recentLogs: logs.filter((log) => !log.habit_id).slice(0, 8),
  };
}
