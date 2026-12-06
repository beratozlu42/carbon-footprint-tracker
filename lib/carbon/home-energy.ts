export type HomeEnergyPeriodType = "weekly" | "monthly";

export type HomeEnergyEntry = {
  id: string;
  period_type: HomeEnergyPeriodType;
  period_start: string;
  period_end: string;
  recurrence_start: string;
  household_members: number;
  electricity_kwh: number;
  electricity_factor_id: number | null;
  electricity_factor_name: string | null;
  electricity_factor_kg_co2e: number | null;
  heating_kwh: number;
  heating_factor_id: number | null;
  heating_factor_name: string | null;
  heating_factor_kg_co2e: number | null;
  updated_at: string;
};

export const HOME_ENERGY_ENTRY_COLUMNS =
  "id, period_type, period_start, period_end, recurrence_start, household_members, electricity_kwh, electricity_factor_id, electricity_factor_name, electricity_factor_kg_co2e, heating_kwh, heating_factor_id, heating_factor_name, heating_factor_kg_co2e, updated_at";

export type HomeEnergyCalculationInput = {
  electricityKwh: number;
  electricityFactorKgCo2e: number | null;
  heatingKwh: number;
  heatingFactorKgCo2e: number | null;
  householdMembers: number;
  periodStart: string;
  periodEnd: string;
};

export type HomeEnergyCalculation = {
  periodDays: number;
  householdPeriodEmissionsKgCo2e: number;
  personPeriodEmissionsKgCo2e: number;
  personDailyEmissionsKgCo2e: number;
  personWeeklyEmissionsKgCo2e: number;
};

function parseDate(value: string): Date {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    throw new Error("Enter a valid period date.");
  }
  return date;
}

function dateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

function daysBetweenInclusive(start: string, end: string): number {
  const startDate = parseDate(start);
  const endDate = parseDate(end);
  const days = Math.round((endDate.getTime() - startDate.getTime()) / 86_400_000) + 1;
  if (days < 1) throw new Error("The period end must be on or after the start.");
  return days;
}

export function getLastCompletedPeriod(
  periodType: HomeEnergyPeriodType,
  asOfDate = new Date(),
): { start: string; end: string } {
  const asOf = new Date(`${dateString(asOfDate)}T00:00:00.000Z`);
  if (Number.isNaN(asOf.getTime())) throw new Error("Could not determine the current date.");

  if (periodType === "weekly") {
    const daysSinceMonday = (asOf.getUTCDay() + 6) % 7;
    const end = new Date(asOf);
    end.setUTCDate(end.getUTCDate() - daysSinceMonday - 1);
    const start = new Date(end);
    start.setUTCDate(start.getUTCDate() - 6);
    return { start: dateString(start), end: dateString(end) };
  }

  if (periodType === "monthly") {
    const end = new Date(Date.UTC(asOf.getUTCFullYear(), asOf.getUTCMonth(), 0));
    const start = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
    return { start: dateString(start), end: dateString(end) };
  }

  throw new Error("Choose a weekly or monthly period.");
}

export function calculateHomeEnergy(
  input: HomeEnergyCalculationInput,
): HomeEnergyCalculation {
  const {
    electricityKwh,
    electricityFactorKgCo2e,
    heatingKwh,
    heatingFactorKgCo2e,
    householdMembers,
    periodStart,
    periodEnd,
  } = input;

  if (
    !Number.isFinite(electricityKwh) ||
    electricityKwh < 0 ||
    !Number.isFinite(heatingKwh) ||
    heatingKwh < 0
  ) {
    throw new Error("Energy usage must be a valid non-negative quantity.");
  }
  if (!Number.isSafeInteger(householdMembers) || householdMembers < 1 || householdMembers > 1000) {
    throw new Error("Enter a household size between 1 and 1000.");
  }
  if (electricityKwh > 0 && (
    electricityFactorKgCo2e === null ||
    !Number.isFinite(electricityFactorKgCo2e) ||
    electricityFactorKgCo2e < 0
  )) {
    throw new Error("Choose a valid electricity emission factor.");
  }
  if (heatingKwh > 0 && (
    heatingFactorKgCo2e === null ||
    !Number.isFinite(heatingFactorKgCo2e) ||
    heatingFactorKgCo2e < 0
  )) {
    throw new Error("Choose a valid heating emission factor.");
  }
  if (electricityKwh === 0 && heatingKwh === 0) {
    throw new Error("Enter electricity or heating usage greater than zero.");
  }

  const periodDays = daysBetweenInclusive(periodStart, periodEnd);
  const householdPeriodEmissionsKgCo2e =
    electricityKwh * (electricityFactorKgCo2e ?? 0) +
    heatingKwh * (heatingFactorKgCo2e ?? 0);
  const personPeriodEmissionsKgCo2e = householdPeriodEmissionsKgCo2e / householdMembers;
  const personDailyEmissionsKgCo2e = personPeriodEmissionsKgCo2e / periodDays;

  if (!Number.isFinite(personDailyEmissionsKgCo2e)) {
    throw new Error("The Home Energy emissions result is not finite.");
  }

  return {
    periodDays,
    householdPeriodEmissionsKgCo2e,
    personPeriodEmissionsKgCo2e,
    personDailyEmissionsKgCo2e,
    personWeeklyEmissionsKgCo2e: personDailyEmissionsKgCo2e * 7,
  };
}

function entryDailyEmissions(entry: HomeEnergyEntry): number {
  return calculateHomeEnergy({
    electricityKwh: entry.electricity_kwh,
    electricityFactorKgCo2e: entry.electricity_factor_kg_co2e,
    heatingKwh: entry.heating_kwh,
    heatingFactorKgCo2e: entry.heating_factor_kg_co2e,
    householdMembers: entry.household_members,
    periodStart: entry.period_start,
    periodEnd: entry.period_end,
  }).personDailyEmissionsKgCo2e;
}

function isNewerEntry(first: HomeEnergyEntry, second: HomeEnergyEntry): boolean {
  const updatedAtDifference = Date.parse(first.updated_at) - Date.parse(second.updated_at);
  return updatedAtDifference > 0 || (updatedAtDifference === 0 && first.id > second.id);
}

export function getHomeEnergyForDate(
  entries: HomeEnergyEntry[],
  date: string,
): { emissionsKgCo2e: number; entry: HomeEnergyEntry } | null {
  parseDate(date);
  const periodEntries = entries.filter(
    (entry) => entry.period_start <= date && date <= entry.period_end,
  );
  if (periodEntries.length > 0) {
    const entry = periodEntries.reduce((latest, candidate) =>
      isNewerEntry(candidate, latest) ? candidate : latest,
    );
    return { emissionsKgCo2e: entryDailyEmissions(entry), entry };
  }

  const recurringEntries = entries.filter((entry) => entry.recurrence_start <= date);
  if (recurringEntries.length === 0) return null;

  const entry = recurringEntries.reduce((latest, candidate) =>
    candidate.recurrence_start > latest.recurrence_start ||
    (candidate.recurrence_start === latest.recurrence_start && isNewerEntry(candidate, latest))
      ? candidate
      : latest,
  );
  return { emissionsKgCo2e: entryDailyEmissions(entry), entry };
}

export function toHomeEnergyEntry(
  row: Omit<HomeEnergyEntry,
    | "household_members"
    | "electricity_kwh"
    | "electricity_factor_kg_co2e"
    | "heating_kwh"
    | "heating_factor_kg_co2e"
  > & {
    household_members: number | string;
    electricity_kwh: number | string;
    electricity_factor_kg_co2e: number | string | null;
    heating_kwh: number | string;
    heating_factor_kg_co2e: number | string | null;
  },
): HomeEnergyEntry {
  return {
    ...row,
    household_members: Number(row.household_members),
    electricity_kwh: Number(row.electricity_kwh),
    electricity_factor_kg_co2e:
      row.electricity_factor_kg_co2e === null ? null : Number(row.electricity_factor_kg_co2e),
    heating_kwh: Number(row.heating_kwh),
    heating_factor_kg_co2e:
      row.heating_factor_kg_co2e === null ? null : Number(row.heating_factor_kg_co2e),
  };
}
