export type WeeklyCheckInChoice = "less" | "same" | "more" | "none";

export type WeeklyCheckInCategory = "transport" | "energy" | "food" | "travel" | "shopping";

export type WeeklyCheckInBaseline = {
  category: WeeklyCheckInCategory;
  label: string;
  weeklyAmount: number;
  unit: string;
  factorKgCo2e: number;
};
