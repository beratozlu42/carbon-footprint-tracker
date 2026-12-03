import type { CategoryMap } from "@/components/dashboard/types";
import type { FocusCategory, RecommendationStyle } from "@/lib/user-preferences";

export type CategoryRecommendation = {
  category: string;
  amount: number;
  style: Exclude<RecommendationStyle, "none">;
  isFocusCategory: boolean;
};

const categories: FocusCategory[] = ["transport", "energy", "food", "travel", "shopping"];

export function chooseCategoryRecommendation(
  categoryTotals: CategoryMap,
  focusCategories: FocusCategory[],
  style: RecommendationStyle | null,
): CategoryRecommendation | null {
  if (style === "none") return null;

  const entries = Object.entries(categoryTotals).filter(([, amount]) => amount > 0);
  const focusedHighest = entries
    .filter(([category]) => focusCategories.includes(category as FocusCategory))
    .sort((first, second) => second[1] - first[1])[0];
  const highest = focusedHighest ?? entries.sort((first, second) => second[1] - first[1])[0];
  if (!highest || !categories.includes(highest[0] as FocusCategory)) return null;

  return {
    category: highest[0],
    amount: Number(highest[1].toFixed(2)),
    style: style ?? "quick_tips",
    isFocusCategory: focusCategories.includes(highest[0] as FocusCategory),
  };
}
