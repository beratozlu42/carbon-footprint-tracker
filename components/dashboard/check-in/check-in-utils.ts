import type { CheckInFrequency } from "@/lib/user-preferences";

const DAY_IN_MS = 24 * 60 * 60 * 1000;

export function getUtcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function isCheckInDue(
  lastCheckInDate: string | null,
  frequency: CheckInFrequency,
  today = new Date(),
): boolean {
  if (!lastCheckInDate) return true;

  const todayDate = new Date(`${getUtcDateString(today)}T00:00:00.000Z`);
  const lastCheckIn = new Date(`${lastCheckInDate}T00:00:00.000Z`);
  const intervalInDays = frequency === "daily" ? 1 : 7;
  return todayDate.getTime() - lastCheckIn.getTime() >= intervalInDays * DAY_IN_MS;
}