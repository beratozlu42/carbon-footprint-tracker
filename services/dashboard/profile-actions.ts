"use server";

import type {
  FocusCategory,
  MainGoal,
  RecommendationStyle,
  TimeCommitment,
  UserPreferences,
} from "@/lib/user-preferences";
import { createClient } from "@/lib/supabase/server";

const focusCategories: FocusCategory[] = ["transport", "energy", "food", "travel", "shopping"];
const mainGoals: MainGoal[] = [
  "understand_footprint",
  "reduce_footprint",
  "track_habits",
  "learn_sustainable_lifestyle",
];
const timeCommitments: TimeCommitment[] = [
  "as_little_as_possible",
  "about_one_minute_daily",
  "more_details",
];
const recommendationStyles: RecommendationStyle[] = [
  "quick_tips",
  "detailed",
  "weekly_challenges",
  "none",
];

export type ProfileUpdateInput = {
  fullName: string;
  country: string;
  city: string;
  yearlyGoalKgCo2e: number | null;
  avatarUrl: string;
  preferences: UserPreferences;
};

export async function updateProfile(input: ProfileUpdateInput): Promise<{ error?: string }> {
  if (
    !input ||
    typeof input.fullName !== "string" ||
    !input.fullName.trim() ||
    typeof input.country !== "string" ||
    typeof input.city !== "string" ||
    typeof input.avatarUrl !== "string" ||
    (input.yearlyGoalKgCo2e !== null &&
      (!Number.isFinite(input.yearlyGoalKgCo2e) || input.yearlyGoalKgCo2e < 0)) ||
    !input.preferences ||
    !["daily", "weekly"].includes(input.preferences.checkInFrequency) ||
    (input.preferences.mainGoal !== null && !mainGoals.includes(input.preferences.mainGoal)) ||
    (input.preferences.timeCommitment !== null &&
      !timeCommitments.includes(input.preferences.timeCommitment)) ||
    !Array.isArray(input.preferences.focusCategories) ||
    input.preferences.focusCategories.some((category) => !focusCategories.includes(category)) ||
    (input.preferences.recommendationStyle !== null &&
      !recommendationStyles.includes(input.preferences.recommendationStyle))
  ) {
    return { error: "Please enter valid profile details." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return { error: "Your session has expired. Please sign in again." };

  const { error } = await supabase
    .from("profiles")
    .update({
      full_name: input.fullName.trim(),
      display_name: input.fullName.trim(),
      country: input.country.trim() || null,
      city: input.city.trim() || null,
      yearly_goal_kg_co2e: input.yearlyGoalKgCo2e,
      avatar_url: input.avatarUrl.trim() || null,
      check_in_frequency: input.preferences.checkInFrequency,
      main_goal: input.preferences.mainGoal,
      time_commitment: input.preferences.timeCommitment,
      focus_categories: input.preferences.focusCategories,
      recommendation_style: input.preferences.recommendationStyle,
    })
    .eq("id", user.id);
  if (error) throw error;
  return {};
}
