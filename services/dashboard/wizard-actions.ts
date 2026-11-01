"use server";

import type { UserPreferences } from "@/lib/user-preferences";
import { createClient } from "@/lib/supabase/server";

export async function saveWizardPreferences(preferences: UserPreferences): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Please sign in again before saving your preferences.");

  const { error } = await supabase
    .from("profiles")
    .update({
      check_in_frequency: preferences.checkInFrequency,
      main_goal: preferences.mainGoal,
      time_commitment: preferences.timeCommitment,
      focus_categories: preferences.focusCategories,
      recommendation_style: preferences.recommendationStyle,
      onboarding_preferences_completed_at: new Date().toISOString(),
    })
    .eq("id", user.id)
    .select("id")
    .single();
  if (error) throw error;
}

export async function saveWizardAssessment(
  items: {
    category: string;
    emission_factor_id: number;
    label: string;
    factor_name: string;
    factor_source: string | null;
    amount: number;
    unit: string;
    factor_kg_co2e: number;
  }[],
): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) throw new Error("Please sign in again before saving your estimate.");

  const { data: completionRecorded, error } = await supabase.rpc(
    "complete_footprint_wizard",
    { p_items: items },
  );
  if (error) throw error;
  return completionRecorded;
}
