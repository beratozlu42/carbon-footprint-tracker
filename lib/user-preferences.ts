export type CheckInFrequency = "daily" | "weekly";

export type MainGoal =
  | "understand_footprint"
  | "reduce_footprint"
  | "track_habits"
  | "learn_sustainable_lifestyle";

export type TimeCommitment =
  | "as_little_as_possible"
  | "about_one_minute_daily"
  | "more_details";

export type FocusCategory = "transport" | "energy" | "food" | "travel" | "shopping";

export type RecommendationStyle =
  | "quick_tips"
  | "detailed"
  | "weekly_challenges"
  | "none";

export type UserPreferences = {
  checkInFrequency: CheckInFrequency;
  mainGoal: MainGoal | null;
  timeCommitment: TimeCommitment | null;
  focusCategories: FocusCategory[];
  recommendationStyle: RecommendationStyle | null;
};

export type WizardPreferenceAnswers = Omit<UserPreferences, "checkInFrequency"> & {
  checkInFrequency: CheckInFrequency | null;
};
