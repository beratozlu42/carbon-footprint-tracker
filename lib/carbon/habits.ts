export type HabitFrequency = "daily" | "weekdays" | "weekends" | "weekly" | "custom";

export function habitOccursOnDate(
  frequency: HabitFrequency,
  activeDays: number[] | null,
  date: string,
): boolean {
  const parsedDate = new Date(`${date}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date
  ) {
    return false;
  }

  const weekday = parsedDate.getUTCDay() || 7;
  switch (frequency) {
    case "daily":
      return true;
    case "weekdays":
      return weekday <= 5;
    case "weekends":
      return weekday >= 6;
    case "weekly":
    case "custom":
      return activeDays?.includes(weekday) ?? false;
  }
}
