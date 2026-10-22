export type WeeklyCheckInCategory = "transport" | "energy" | "food" | "travel" | "shopping";

export type WeeklyCheckInBaseline = {
  category: WeeklyCheckInCategory;
  label: string;
  emissionFactorId: number | null;
  factorName: string;
  weeklyAmount: number;
  unit: string;
  factorKgCo2e: number;
};

export type WeeklyCheckInFactor = {
  id: number;
  category: WeeklyCheckInCategory;
  name: string;
  unit: string;
  factorKgCo2e: number;
};

export type WeeklyCheckInSelection = {
  choiceId: string;
  emissionFactorId: number | null;
  amount: string;
};
