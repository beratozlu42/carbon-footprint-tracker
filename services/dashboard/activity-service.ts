import { createClient } from "@/lib/supabase/server";
import { habitOccursOnDate, type HabitFrequency } from "@/lib/carbon/habits";
import {
  getHomeEnergyForDate,
  HOME_ENERGY_ENTRY_COLUMNS,
  toHomeEnergyEntry,
} from "@/lib/carbon/home-energy";

const categories = ["transport", "energy", "food", "travel", "shopping"] as const;

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function getActivityPageData(requestedDate?: string) {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const today = new Date().toISOString().slice(0, 10);
  const date = requestedDate && isValidDate(requestedDate) ? requestedDate : today;
  const selectedDate = date > today ? today : date;
  const [factorsResponse, activitiesResponse, habitsResponse, homeEnergyResponse] = await Promise.all([
    supabase
      .from("emission_factors")
      .select("id, category, name, unit, factor_kg_co2e, description, source, geographical_scope, reference_year, calculation_boundary")
      .eq("is_custom", false)
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("activity_logs")
      .select("id, category, emission_factor_id, habit_id, label, amount, unit, factor_kg_co2e, emissions_kg_co2e, entry_mode, notes, input_details")
      .eq("user_id", user.id)
      .eq("log_date", selectedDate)
      .order("created_at", { ascending: true }),
    supabase
      .from("habits")
      .select("id, category, emission_factor_id, label, amount, frequency, active_days, effective_from, effective_to, factor_name, factor_unit, factor_kg_co2e, factor_source, factor_geographical_scope, factor_reference_year, factor_calculation_boundary")
      .eq("user_id", user.id)
      .lte("effective_from", selectedDate)
      .or(`effective_to.is.null,effective_to.gte.${selectedDate}`),
    supabase
      .from("home_energy_entries")
      .select(HOME_ENERGY_ENTRY_COLUMNS)
      .eq("user_id", user.id)
      .lte("period_start", selectedDate),
  ]);
  if (factorsResponse.error) throw factorsResponse.error;
  if (activitiesResponse.error) throw activitiesResponse.error;
  if (habitsResponse.error) throw habitsResponse.error;
  if (homeEnergyResponse.error) throw homeEnergyResponse.error;

  const homeEnergyEntries = (homeEnergyResponse.data ?? []).map(toHomeEnergyEntry);
  const homeEnergyForDate = getHomeEnergyForDate(homeEnergyEntries, selectedDate);
  const savedAdjustments = new Map(
    (activitiesResponse.data ?? [])
      .filter((activity) => activity.habit_id)
      .map((activity) => [activity.habit_id, activity]),
  );

  return {
    date: selectedDate,
    today,
    factors: (factorsResponse.data ?? [])
      .filter((factor) => categories.includes(factor.category as (typeof categories)[number]))
      .map((factor) => ({
        id: factor.id,
        category: factor.category,
        name: factor.name,
        unit: factor.unit,
        factorKgCo2e: Number(factor.factor_kg_co2e),
        description: factor.description,
        source: factor.source,
        geographicalScope: factor.geographical_scope,
        referenceYear: factor.reference_year,
        calculationBoundary: factor.calculation_boundary,
      })),
    activities: (activitiesResponse.data ?? []).map((activity) => ({
      ...activity,
      amount: Number(activity.amount),
      factor_kg_co2e: Number(activity.factor_kg_co2e),
      emissions_kg_co2e: Number(activity.emissions_kg_co2e),
    })).filter((activity) => !activity.habit_id && !(homeEnergyForDate && activity.category === "energy")),
    habits: (habitsResponse.data ?? [])
      .filter((habit) =>
        habitOccursOnDate(habit.frequency as HabitFrequency, habit.active_days, selectedDate),
      )
      .filter((habit) => !(homeEnergyForDate && habit.category === "energy"))
      .map((habit) => {
        const adjustment = savedAdjustments.get(habit.id);
        return {
          id: habit.id,
          category: habit.category,
          emissionFactorId: habit.emission_factor_id,
          label: habit.factor_name ?? habit.label,
          amount: Number(habit.amount),
          unit: habit.factor_unit,
          factorKgCo2e: habit.factor_kg_co2e === null ? null : Number(habit.factor_kg_co2e),
          source: habit.factor_source,
          geographicalScope: habit.factor_geographical_scope,
          referenceYear: habit.factor_reference_year,
          calculationBoundary: habit.factor_calculation_boundary,
          adjustment: adjustment
            ? {
                level: adjustment.entry_mode,
                amount: Number(adjustment.amount),
                emissionsKgCo2e: Number(adjustment.emissions_kg_co2e),
              }
            : null,
        };
      }),
    homeEnergy: homeEnergyForDate
      ? {
        emissionsKgCo2e: homeEnergyForDate.emissionsKgCo2e,
        periodStart: homeEnergyForDate.entry.period_start,
        periodEnd: homeEnergyForDate.entry.period_end,
        householdMembers: homeEnergyForDate.entry.household_members,
        }
      : null,
  };
}
