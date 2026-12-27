export type ComparableWeek = {
  totalKgCo2e: number | null;
  trackedDays: number;
  usedWeeklyLegacy: boolean;
};

export type CategoryTrendPoint = {
  index: number;
  value: number;
};

export function splitCategoryTrendSegments(
  values: readonly (number | null)[],
): CategoryTrendPoint[][] {
  const segments: CategoryTrendPoint[][] = [];
  for (const [index, value] of values.entries()) {
    if (value === null) continue;

    const segment = segments[segments.length - 1];
    if (!segment || index !== segment[segment.length - 1].index + 1) segments.push([]);
    segments[segments.length - 1].push({ index, value });
  }
  return segments;
}

export function getPreviousPeriodChangePct(weeks: ComparableWeek[]): number | null {
  const comparableWeeks = weeks.filter((week) => week.totalKgCo2e !== null);
  const latest = comparableWeeks.at(-1);
  const previous = comparableWeeks.at(-2);

  if (
    !latest ||
    !previous ||
    (latest.trackedDays !== 7 && !latest.usedWeeklyLegacy) ||
    (previous.trackedDays !== 7 && !previous.usedWeeklyLegacy) ||
    previous.totalKgCo2e === null ||
    previous.totalKgCo2e <= 0 ||
    latest.totalKgCo2e === null
  ) {
    return null;
  }

  return Math.round(((latest.totalKgCo2e - previous.totalKgCo2e) / previous.totalKgCo2e) * 100);
}
