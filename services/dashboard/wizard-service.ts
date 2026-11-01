import type { WizardFactor } from "@/components/dashboard/wizard/types";
import type {
  FocusCategory,
  MainGoal,
  RecommendationStyle,
  TimeCommitment,
  UserPreferences,
} from "@/lib/user-preferences";
import { createClient } from "@/lib/supabase/server";

export async function getWizardPageData() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const [factorsResponse, assessmentResponse, profileResponse] = await Promise.all([
    supabase
      .from("emission_factors")
      .select("id, category, name, unit, factor_kg_co2e, description, source")
      .eq("is_custom", false)
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("footprint_assessments")
      .select("id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle(),
    supabase
      .from("profiles")
      .select("check_in_frequency, main_goal, time_commitment, focus_categories, recommendation_style, onboarding_preferences_completed_at")
      .eq("id", user.id)
      .maybeSingle(),
  ]);
  if (assessmentResponse.error) throw assessmentResponse.error;
  if (profileResponse.error) throw profileResponse.error;

  const factors: WizardFactor[] = (factorsResponse.data ?? []).map((factor) => ({
    id: factor.id,
    category: factor.category as WizardFactor["category"],
    name: factor.name,
    unit: factor.unit,
    factorKgCo2e: Number(factor.factor_kg_co2e),
    description: factor.description,
    source: factor.source,
  }));
  const profile = profileResponse.data;
  const goals: MainGoal[] = ["understand_footprint", "reduce_footprint", "track_habits", "learn_sustainable_lifestyle"];
  const timeCommitments: TimeCommitment[] = ["as_little_as_possible", "about_one_minute_daily", "more_details"];
  const recommendationStyles: RecommendationStyle[] = ["quick_tips", "detailed", "weekly_challenges", "none"];
  const categories: FocusCategory[] = ["transport", "energy", "food", "travel", "shopping"];
  const initialPreferences: UserPreferences = {
    checkInFrequency: profile?.check_in_frequency === "daily" ? "daily" : "weekly",
    mainGoal: goals.find((value) => value === profile?.main_goal) ?? null,
    timeCommitment: timeCommitments.find((value) => value === profile?.time_commitment) ?? null,
    focusCategories: Array.isArray(profile?.focus_categories)
      ? profile.focus_categories.filter((value): value is FocusCategory => categories.includes(value))
      : [],
    recommendationStyle: recommendationStyles.find((value) => value === profile?.recommendation_style) ?? null,
  };

  return {
    factors,
    queryError: factorsResponse.error?.message ?? null,
    wizardCompleted: Boolean(assessmentResponse.data),
    preferencesCompleted: Boolean(profile?.onboarding_preferences_completed_at),
    initialPreferences,
  };
}
