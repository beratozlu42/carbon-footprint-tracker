import { createClient } from "@/lib/supabase/server";
import type { HabitFrequency } from "@/lib/carbon/habits";

export async function getHabitPageData() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const [habitsResponse, factorsResponse] = await Promise.all([
    supabase
      .from("habits")
      .select("id, category, emission_factor_id, label, amount, frequency, active_days, effective_from, factor_name, factor_unit, factor_kg_co2e, factor_source, factor_geographical_scope, factor_reference_year, factor_calculation_boundary")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: true }),
    supabase
      .from("emission_factors")
      .select("id, category, name, unit, factor_kg_co2e, description, source, geographical_scope, reference_year, calculation_boundary")
      .eq("is_custom", false)
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
  ]);
  if (habitsResponse.error) throw habitsResponse.error;
  if (factorsResponse.error) throw factorsResponse.error;

  return {
    habits: (habitsResponse.data ?? []).map((habit) => ({
      ...habit,
      amount: Number(habit.amount),
      frequency: habit.frequency as HabitFrequency,
      active_days: habit.active_days ?? [],
      factor_kg_co2e: habit.factor_kg_co2e === null ? null : Number(habit.factor_kg_co2e),
    })),
    factors: (factorsResponse.data ?? []).map((factor) => ({
      ...factor,
      factor_kg_co2e: Number(factor.factor_kg_co2e),
    })),
  };
}
