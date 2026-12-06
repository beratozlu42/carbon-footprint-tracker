"use server";

import {
  calculateHomeEnergy,
  getLastCompletedPeriod,
  type HomeEnergyCalculation,
  type HomeEnergyPeriodType,
} from "@/lib/carbon/home-energy";
import { createClient } from "@/lib/supabase/server";

type SaveHomeEnergyInput = {
  periodType: HomeEnergyPeriodType;
  periodStart: string;
  periodEnd: string;
  householdMembers: number;
  electricityKwh: number;
  electricityFactorId: number | null;
  heatingKwh: number;
  heatingFactorId: number | null;
};

function isPeriodType(value: unknown): value is HomeEnergyPeriodType {
  return value === "weekly" || value === "monthly";
}

function isOptionalFactorId(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isSafeInteger(value) && value > 0);
}

function isDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function saveHomeEnergyEntry(
  input: SaveHomeEnergyInput,
): Promise<{ error?: string }> {
  if (
    !input ||
    !isPeriodType(input.periodType) ||
    !isDate(input.periodStart) ||
    !isDate(input.periodEnd) ||
    !Number.isSafeInteger(input.householdMembers) ||
    input.householdMembers < 1 ||
    input.householdMembers > 1000 ||
    !Number.isFinite(input.electricityKwh) ||
    input.electricityKwh < 0 ||
    input.electricityKwh > 99_999_999.9999 ||
    !isOptionalFactorId(input.electricityFactorId) ||
    !Number.isFinite(input.heatingKwh) ||
    input.heatingKwh < 0 ||
    input.heatingKwh > 99_999_999.9999 ||
    !isOptionalFactorId(input.heatingFactorId) ||
    (input.electricityKwh > 0 && input.electricityFactorId === null) ||
    (input.heatingKwh > 0 && input.heatingFactorId === null) ||
    (input.electricityKwh === 0 && input.heatingKwh === 0)
  ) {
    return { error: "Enter valid energy usage, emission factors, and household size." };
  }

  const today = new Date().toISOString().slice(0, 10);
  const period = getLastCompletedPeriod(input.periodType, new Date(`${today}T00:00:00.000Z`));
  if (input.periodStart !== period.start || input.periodEnd !== period.end) {
    return { error: "The selected period has changed. Reload the page and try again." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return { error: "Please sign in again before saving Home Energy." };

  const factorIds = [
    input.electricityFactorId,
    input.heatingFactorId,
  ].filter((factorId): factorId is number => factorId !== null);
  const { data: factors, error: factorsError } = factorIds.length > 0
    ? await supabase
        .from("emission_factors")
        .select("id, category, name, factor_kg_co2e")
        .in("id", [...new Set(factorIds)])
        .eq("is_custom", false)
    : { data: [], error: null };
  if (factorsError) throw factorsError;

  const findFactor = (factorId: number | null) =>
    factorId === null ? null : (factors ?? []).find(
      (factor) => factor.id === factorId && factor.category === "energy",
    ) ?? null;
  const electricityFactor = findFactor(input.electricityFactorId);
  const heatingFactor = findFactor(input.heatingFactorId);
  if (
    (input.electricityFactorId !== null && !electricityFactor) ||
    (input.heatingFactorId !== null && !heatingFactor)
  ) {
    return { error: "A selected Home Energy factor is unavailable. Reload and try again." };
  }

  const electricityKwh = Number(input.electricityKwh.toFixed(4));
  const heatingKwh = Number(input.heatingKwh.toFixed(4));
  const electricityFactorKgCo2e = electricityFactor
    ? Number(electricityFactor.factor_kg_co2e)
    : null;
  const heatingFactorKgCo2e = heatingFactor
    ? Number(heatingFactor.factor_kg_co2e)
    : null;
  let calculation: HomeEnergyCalculation;
  try {
    calculation = calculateHomeEnergy({
      electricityKwh,
      electricityFactorKgCo2e,
      heatingKwh,
      heatingFactorKgCo2e,
      householdMembers: input.householdMembers,
      periodStart: period.start,
      periodEnd: period.end,
    });
  } catch (error) {
    return {
      error: error instanceof Error ? error.message : "Could not calculate Home Energy emissions.",
    };
  }
  if (calculation.householdPeriodEmissionsKgCo2e > 99_999_999.9999) {
    return { error: "That usage is too large to calculate. Enter a smaller amount." };
  }

  const { error } = await supabase
    .from("home_energy_entries")
    .upsert(
      {
        user_id: user.id,
        period_type: input.periodType,
        period_start: period.start,
        period_end: period.end,
        recurrence_start: today,
        household_members: input.householdMembers,
        electricity_kwh: electricityKwh,
        electricity_factor_id: electricityFactor?.id ?? null,
        electricity_factor_name: electricityFactor?.name ?? null,
        electricity_factor_kg_co2e: electricityFactorKgCo2e,
        heating_kwh: heatingKwh,
        heating_factor_id: heatingFactor?.id ?? null,
        heating_factor_name: heatingFactor?.name ?? null,
        heating_factor_kg_co2e: heatingFactorKgCo2e,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,period_start,period_end" },
    );
  if (error) return { error: error.message };
  return {};
}
