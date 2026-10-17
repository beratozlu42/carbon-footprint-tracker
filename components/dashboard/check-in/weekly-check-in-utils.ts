const DAY_IN_MILLISECONDS = 24 * 60 * 60 * 1000;

export function getUtcDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function isWeeklyCheckInDue(lastCheckInDate: string | null, today = new Date()): boolean {
  if (!lastCheckInDate) return true;

  const todayDate = new Date(`${getUtcDateString(today)}T00:00:00.000Z`);
  const lastCheckIn = new Date(`${lastCheckInDate}T00:00:00.000Z`);
  return todayDate.getTime() - lastCheckIn.getTime() >= 7 * DAY_IN_MILLISECONDS;
}