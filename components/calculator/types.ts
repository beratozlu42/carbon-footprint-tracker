export type CalculatorCategory =
  | "transport"
  | "energy"
  | "food"
  | "travel"
  | "shopping";

export type CalculatorValues = Record<CalculatorCategory, number>;

export type CalculatorCategoryDefinition = {
  id: CalculatorCategory;
  label: string;
  description: string;
  unit: string;
  factor: number;
  hint: string;
};
