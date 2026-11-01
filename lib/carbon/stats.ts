export type ComparableWeek = {
  totalKgCo2e: number | null;
  trackedDays: number;
  usedWeeklyLegacy: boolean;
};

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
