import { createClient } from "@/lib/supabase/server";
import type { FocusCategory, UserPreferences } from "@/lib/user-preferences";

export async function getDashboardProfileData() {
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
      .select("full_name, display_name, country, city, yearly_goal_kg_co2e, avatar_url, check_in_frequency, main_goal, time_commitment, focus_categories, recommendation_style")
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

  const profile = profileResponse.data;
  const categories: FocusCategory[] = ["transport", "energy", "food", "travel", "shopping"];
  const preferences: UserPreferences = {
    checkInFrequency: profile?.check_in_frequency === "daily" ? "daily" : "weekly",
    mainGoal: profile?.main_goal ?? null,
    timeCommitment: profile?.time_commitment ?? null,
    focusCategories: Array.isArray(profile?.focus_categories)
      ? profile.focus_categories.filter((value): value is FocusCategory => categories.includes(value))
      : [],
    recommendationStyle: profile?.recommendation_style ?? null,
  };

  return {
    user,
    profile,
    wizardCompleted: Boolean(assessmentResponse.data),
    preferences,
    initialFullName:
      profile?.full_name ??
      profile?.display_name ??
      user.user_metadata?.full_name ??
      user.email?.split("@")[0] ??
      "",
  };
}
