import type { CategoryMap } from "@/components/dashboard/types";
import type { FocusCategory, RecommendationStyle } from "@/lib/user-preferences";

export type Recommendation = {
  id: string;
  category: string;
  title: string;
  description: string;
  reason: string;
  priority: number;
  relatedActivityType?: string;
  relatedCategory?: FocusCategory;
  actionLabel: string;
  actionHref: string;
};

export type RecommendationActivityMap = Record<string, Record<string, number>>;

export type RecommendationManualActivity = {
  category: string;
  label: string;
  logDate: string;
  habitId: string | null;
  notes: string | null;
};

export type RecommendationHabit = {
  category: string;
  label: string;
  factorName: string | null;
  effectiveFrom: string;
  effectiveTo: string | null;
};

export type RecommendationInput = {
  categoryTotals: CategoryMap;
  activityEmissionsByCategory: RecommendationActivityMap;
  manualActivities: RecommendationManualActivity[];
  habits: RecommendationHabit[];
  focusCategories: FocusCategory[];
  style: RecommendationStyle | null;
  today: string;
};

export type CategoryRecommendation = {
  category: string;
  amount: number;
  style: Exclude<RecommendationStyle, "none">;
  isFocusCategory: boolean;
};

const categories: FocusCategory[] = ["transport", "energy", "food", "travel", "shopping"];
const categoryNames: Record<FocusCategory, string> = {
  transport: "Transport",
  energy: "Home energy",
  food: "Food",
  travel: "Travel",
  shopping: "Shopping",
};
const REPEATED_ACTIVITY_THRESHOLD = 3;
const RECURRENCE_WINDOW_DAYS = 30;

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

function compareLabels(first: string, second: string): number {
  const firstNormalized = first.toLowerCase();
  const secondNormalized = second.toLowerCase();
  return firstNormalized < secondNormalized ? -1 : firstNormalized > secondNormalized ? 1 : 0;
}

function normalizeActivityLabel(label: string): string {
  return label.trim().replace(/\s+/g, " ").toLowerCase();
}

function formatEmissions(amount: number): string {
  return amount.toFixed(2);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function findHighestCategory(
  categoryTotals: CategoryMap,
  focusCategories: FocusCategory[],
): [FocusCategory, number] | null {
  const entries = Object.entries(categoryTotals)
    .filter(
      ([category, amount]) =>
        categories.includes(category as FocusCategory) &&
        Number.isFinite(amount) &&
        amount > 0,
    )
    .map(([category, amount]) => [category as FocusCategory, amount] as const)
    .sort(
      ([firstCategory, firstAmount], [secondCategory, secondAmount]) =>
        secondAmount - firstAmount ||
        Number(focusCategories.includes(secondCategory)) -
          Number(focusCategories.includes(firstCategory)) ||
        categories.indexOf(firstCategory) - categories.indexOf(secondCategory),
    );

  const highest = entries[0];
  return highest ? [highest[0], highest[1]] : null;
}

function findHighestActivity(
  activities: Record<string, number> | undefined,
): [string, number] | null {
  const entries = Object.entries(activities ?? {})
    .filter(([label, amount]) => label.trim() !== "" && Number.isFinite(amount) && amount > 0)
    .sort(
      ([firstLabel, firstAmount], [secondLabel, secondAmount]) =>
        secondAmount - firstAmount || compareLabels(firstLabel, secondLabel),
    );
  return entries[0] ?? null;
}

function buildHighImpactRecommendation(
  category: FocusCategory,
  categoryTotal: number,
  activity: [string, number],
): Recommendation | null {
  const [activityLabel, activityTotal] = activity;
  const categoryName = categoryNames[category];
  const reason = `${activityLabel} is the largest recorded activity within ${categoryName} (${formatEmissions(activityTotal)} kg CO₂e of ${formatEmissions(categoryTotal)} kg CO₂e), your highest-emitting category in the latest recorded week.`;

  if (category === "transport" && /\bcar\b/i.test(activityLabel)) {
    return {
      id: "reduce-car-trip",
      category,
      title: "Reduce one car trip",
      description:
        "When practical, try replacing one car trip per week with public transport, cycling, or walking.",
      reason,
      priority: 100,
      relatedActivityType: activityLabel,
      relatedCategory: category,
      actionLabel: "Review activities",
      actionHref: "/dashboard/check-in",
    };
  }

  if (category === "food" && /\bbeef\b/i.test(activityLabel)) {
    return {
      id: "replace-beef-meal",
      category,
      title: "Try a lower-emission meal",
      description:
        "Consider replacing one beef meal per week with a lower-emission alternative that works for you.",
      reason,
      priority: 100,
      relatedActivityType: activityLabel,
      relatedCategory: category,
      actionLabel: "Review activities",
      actionHref: "/dashboard/check-in",
    };
  }

  if (category === "energy") {
    return {
      id: "review-home-energy",
      category,
      title: "Review home energy use",
      description:
        "Consider reducing unnecessary electricity or heating use when practical.",
      reason,
      priority: 100,
      relatedActivityType: activityLabel,
      relatedCategory: category,
      actionLabel: "Review activities",
      actionHref: "/dashboard/check-in",
    };
  }

  if (category === "shopping") {
    return {
      id: "review-shopping",
      category,
      title: "Consider a second-hand option",
      description:
        "Before your next purchase, consider whether it is needed or whether a second-hand option would work.",
      reason,
      priority: 100,
      relatedActivityType: activityLabel,
      relatedCategory: category,
      actionLabel: "Review activities",
      actionHref: "/dashboard/check-in",
    };
  }

  return null;
}

function findRepeatedActivities(
  activities: RecommendationManualActivity[],
  habits: RecommendationHabit[],
  today: string,
): Array<{ category: FocusCategory; label: string; count: number }> {
  const todayDate = new Date(`${today}T00:00:00.000Z`);
  if (!isValidDate(today)) return [];
  todayDate.setUTCDate(todayDate.getUTCDate() - (RECURRENCE_WINDOW_DAYS - 1));
  const windowStart = todayDate.toISOString().slice(0, 10);
  const counts = new Map<string, { category: FocusCategory; label: string; count: number }>();

  for (const activity of activities) {
    if (
      activity.habitId ||
      activity.notes?.startsWith("Daily check-in:") ||
      activity.notes?.startsWith("Weekly check-in:") ||
      !isValidDate(activity.logDate) ||
      activity.logDate < windowStart ||
      activity.logDate > today
    ) {
      continue;
    }

    if (!categories.includes(activity.category as FocusCategory)) continue;
    const category = activity.category as FocusCategory;
    const key = `${category}:${normalizeActivityLabel(activity.label)}`;
    if (!normalizeActivityLabel(activity.label)) continue;

    const current = counts.get(key);
    if (current) {
      current.count += 1;
    } else {
      counts.set(key, { category, label: activity.label.trim(), count: 1 });
    }
  }

  return [...counts.values()]
    .filter(({ category, label, count }) => {
      if (count < REPEATED_ACTIVITY_THRESHOLD) return false;
      const normalizedLabel = normalizeActivityLabel(label);
      return !habits.some(
        (habit) =>
          habit.category === category &&
          habit.effectiveFrom <= today &&
          (habit.effectiveTo === null || habit.effectiveTo >= today) &&
          [habit.factorName, habit.label]
            .filter((value): value is string => Boolean(value))
            .some((value) => normalizeActivityLabel(value) === normalizedLabel),
      );
    })
    .sort(
      (first, second) =>
        second.count - first.count ||
        categories.indexOf(first.category) - categories.indexOf(second.category) ||
        compareLabels(first.label, second.label),
    );
}

function buildHabitRecommendation(
  repeatedActivities: Array<{ category: FocusCategory; label: string; count: number }>,
  focusCategories: FocusCategory[],
): Recommendation | null {
  if (repeatedActivities.length === 0) return null;

  if (repeatedActivities.length === 1) {
    const activity = repeatedActivities[0];
    return {
      id: `create-habit-${activity.category}-${normalizeActivityLabel(activity.label).replace(/\s+/g, "-")}`,
      category: activity.category,
      title: `Add ${activity.label} as a recurring habit`,
      description:
        `You could save time by setting up ${activity.label} as a recurring routine instead of entering it manually.`,
      reason: `You manually recorded ${activity.label} ${activity.count} times in the last 30 days, and no matching active routine was found.`,
      priority: focusCategories.includes(activity.category) ? 60 : 50,
      relatedActivityType: activity.label,
      relatedCategory: activity.category,
      actionLabel: "Set up a routine",
      actionHref: "/dashboard/habits",
    };
  }

  const activityNames = repeatedActivities
    .slice(0, 3)
    .map((activity) => activity.label)
    .join(", ");
  const categoriesInFocus = repeatedActivities.some((activity) =>
    focusCategories.includes(activity.category),
  );
  return {
    id: "set-up-recurring-habits",
    category: "habits",
    title: "Set up recurring routines",
    description:
      "Adding these repeated activities as routines could make daily tracking faster.",
    reason: `You manually recorded ${activityNames}${repeatedActivities.length > 3 ? ", and other activities" : ""} at least three times in the last 30 days, with no matching active routines.`,
    priority: categoriesInFocus ? 60 : 50,
    actionLabel: "Set up routines",
    actionHref: "/dashboard/habits",
  };
}

export function getRecommendations(input: RecommendationInput): Recommendation[] {
  if (input.style === "none") return [];

  const recommendations: Recommendation[] = [];
  const highestCategory = findHighestCategory(input.categoryTotals, input.focusCategories);
  if (highestCategory) {
    const [category, categoryTotal] = highestCategory;
    const highestActivity = findHighestActivity(input.activityEmissionsByCategory[category]);
    if (highestActivity) {
      const recommendation = buildHighImpactRecommendation(
        category,
        categoryTotal,
        highestActivity,
      );
      if (recommendation) recommendations.push(recommendation);
    }
  }

  const repeatedActivities = findRepeatedActivities(
    input.manualActivities,
    input.habits,
    input.today,
  );
  const habitRecommendation = buildHabitRecommendation(
    repeatedActivities,
    input.focusCategories,
  );
  if (habitRecommendation) recommendations.push(habitRecommendation);

  const rankedRecommendations = recommendations
    .sort(
      (first, second) =>
        second.priority - first.priority ||
        compareLabels(first.category, second.category) ||
        compareLabels(first.id, second.id),
    )
    .slice(0, 3);

  if (input.style === "weekly_challenges") {
    return rankedRecommendations.map((recommendation) => ({
      ...recommendation,
      description: `This week's challenge: ${recommendation.description}`,
    }));
  }

  if (input.style === "detailed") {
    return rankedRecommendations.map((recommendation) => ({
      ...recommendation,
      description: `${recommendation.description} Your footprint values are estimates; this suggestion is not a guaranteed reduction.`,
    }));
  }

  return rankedRecommendations;
}
