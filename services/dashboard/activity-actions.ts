"use server";

import { createClient } from "@/lib/supabase/server";

const categories = ["transport", "energy", "food", "travel", "shopping"] as const;
type ActivityCategory = (typeof categories)[number];

export type ActivityInput = {
  id?: string;
  category: string;
  emissionFactorId: number;
  amount: number;
  logDate: string;
};

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isActivityCategory(value: string): value is ActivityCategory {
  return categories.includes(value as ActivityCategory);
}

export async function saveActivity(input: ActivityInput): Promise<{ error?: string }> {
  if (!input || typeof input !== "object") return { error: "Enter valid activity details." };
  if (typeof input.category !== "string" || !isActivityCategory(input.category)) {
    return { error: "Choose a valid activity category." };
  }
  if (input.category === "energy" && input.id === undefined) {
    return { error: "Home Energy is tracked by week or month. Use the Home Energy page instead." };
  }
  if (typeof input.emissionFactorId !== "number") {
    return { error: "Choose a valid activity type." };
  }
  if (!Number.isSafeInteger(input.emissionFactorId) || input.emissionFactorId < 1) {
    return { error: "Choose a valid activity type." };
  }
  if (typeof input.amount !== "number" || !Number.isFinite(input.amount) || input.amount < 0 || input.amount > 99_999_999.9999) {
    return { error: "Enter a valid, non-negative quantity." };
  }
  if (typeof input.logDate !== "string" || !isValidDate(input.logDate)) {
    return { error: "Choose a valid activity date." };
  }
  if (input.logDate > new Date().toISOString().slice(0, 10)) {
    return { error: "Activities can only be recorded for today or an earlier date." };
  }
  if (input.id !== undefined && (typeof input.id !== "string" || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(input.id))) {
    return { error: "The activity could not be identified." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return { error: "Please sign in again before saving an activity." };

  const { data: factor, error: factorError } = await supabase
    .from("emission_factors")
    .select("id, category, name, unit, factor_kg_co2e, source, description, geographical_scope, reference_year, calculation_boundary")
    .eq("id", input.emissionFactorId)
    .eq("category", input.category)
    .maybeSingle();
  if (factorError) throw factorError;
  if (!factor) return { error: "That activity type is no longer available. Reload and try again." };

  const factorValue = Number(factor.factor_kg_co2e);
  if (!Number.isFinite(factorValue) || factorValue < 0) {
    return { error: "The selected emission factor is invalid. Choose another activity type." };
  }

  const amount = Number(input.amount.toFixed(4));
  const emissions = amount * factorValue;
  if (!Number.isFinite(emissions) || emissions > 99_999_999.9999) {
    return { error: "That quantity is too large to calculate. Enter a smaller amount." };
  }

  const activity = {
    user_id: user.id,
    category: factor.category,
    emission_factor_id: factor.id,
    habit_id: null,
    log_date: input.logDate,
    label: factor.name,
    amount,
    unit: factor.unit,
    factor_kg_co2e: factor.factor_kg_co2e,
    input_details: {
      quantity: amount,
      unit: factor.unit,
      factor: {
        id: factor.id,
        name: factor.name,
        source: factor.source,
        description: factor.description,
        geographical_scope: factor.geographical_scope,
        reference_year: factor.reference_year,
        calculation_boundary: factor.calculation_boundary,
      },
    },
    entry_mode: "manual" as const,
  };

  const { error } = input.id
    ? await supabase
        .from("activity_logs")
        .update(activity)
        .eq("id", input.id)
        .eq("user_id", user.id)
        .select("id")
        .single()
    : await supabase
        .from("activity_logs")
        .insert(activity)
        .select("id")
        .single();

  if (error) {
    if (error.code === "PGRST116") return { error: "This activity could not be found. Reload and try again." };
    throw error;
  }
  return {};
}

export async function deleteActivity(id: string): Promise<{ error?: string }> {
  if (typeof id !== "string" || !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(id)) {
    return { error: "The activity could not be identified." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return { error: "Please sign in again before deleting an activity." };

  const { data, error } = await supabase
    .from("activity_logs")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();
  if (error) throw error;
  if (!data) return { error: "This activity could not be found. Reload and try again." };
  return {};
}
