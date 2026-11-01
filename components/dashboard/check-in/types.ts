export type CheckInCategory = "transport" | "energy" | "food" | "travel" | "shopping";

export type CheckInBaseline = {
  category: CheckInCategory;
  label: string;
  emissionFactorId: number | null;
  factorName: string;
  weeklyAmount: number;
  unit: string;
  factorKgCo2e: number;
};

export type CheckInFactor = {
  id: number;
  category: CheckInCategory;
  name: string;
  unit: string;
  factorKgCo2e: number;
};

export type CheckInSelection = {
  choiceId: string;
  emissionFactorId: number | null;
  amount: string;
};
