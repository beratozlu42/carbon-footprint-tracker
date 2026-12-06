import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateHomeEnergy,
  getHomeEnergyForDate,
  getLastCompletedPeriod,
} from "../lib/carbon/home-energy.ts";

test("calculates period emissions and distributes an equal per-person daily and weekly share", () => {
  const result = calculateHomeEnergy({
    electricityKwh: 120,
    electricityFactorKgCo2e: 0.276,
    heatingKwh: 0,
    heatingFactorKgCo2e: null,
    householdMembers: 2,
    periodStart: "2026-03-01",
    periodEnd: "2026-03-31",
  });

  assert.equal(result.periodDays, 31);
  assert.ok(Math.abs(result.householdPeriodEmissionsKgCo2e - 33.12) < 1e-12);
  assert.ok(Math.abs(result.personPeriodEmissionsKgCo2e - 16.56) < 1e-12);
  assert.ok(Math.abs(result.personDailyEmissionsKgCo2e - (16.56 / 31)) < 1e-12);
  assert.ok(Math.abs(result.personWeeklyEmissionsKgCo2e - ((16.56 / 31) * 7)) < 1e-12);
});

test("selects the previous complete calendar month or week", () => {
  const asOfDate = new Date("2026-04-15T00:00:00.000Z");
  assert.deepEqual(getLastCompletedPeriod("monthly", asOfDate), {
    start: "2026-03-01",
    end: "2026-03-31",
  });
  assert.deepEqual(getLastCompletedPeriod("weekly", asOfDate), {
    start: "2026-04-06",
    end: "2026-04-12",
  });
});

test("combines electricity and heating using their selected emission factors", () => {
  const result = calculateHomeEnergy({
    electricityKwh: 90,
    electricityFactorKgCo2e: 0.276,
    heatingKwh: 50,
    heatingFactorKgCo2e: 0.202,
    householdMembers: 2,
    periodStart: "2026-03-01",
    periodEnd: "2026-03-31",
  });

  assert.ok(Math.abs(result.householdPeriodEmissionsKgCo2e - 34.94) < 1e-12);
  assert.ok(Math.abs(result.personPeriodEmissionsKgCo2e - 17.47) < 1e-12);
});

test("uses a saved period for its dates and the latest recurring rate afterward", () => {
  const entries = [
    {
      id: "monthly",
      period_type: "monthly",
      period_start: "2026-01-01",
      period_end: "2026-01-31",
      recurrence_start: "2026-02-01",
      household_members: 1,
      electricity_kwh: 310,
      electricity_factor_id: 1,
      electricity_factor_name: "Electricity",
      electricity_factor_kg_co2e: 0.1,
      heating_kwh: 0,
      heating_factor_id: null,
      heating_factor_name: null,
      heating_factor_kg_co2e: null,
      updated_at: "2026-02-01T00:00:00.000Z",
    },
    {
      id: "weekly",
      period_type: "weekly",
      period_start: "2026-02-02",
      period_end: "2026-02-08",
      recurrence_start: "2026-02-10",
      household_members: 1,
      electricity_kwh: 140,
      electricity_factor_id: 1,
      electricity_factor_name: "Electricity",
      electricity_factor_kg_co2e: 0.1,
      heating_kwh: 0,
      heating_factor_id: null,
      heating_factor_name: null,
      heating_factor_kg_co2e: null,
      updated_at: "2026-02-10T00:00:00.000Z",
    },
  ];

  assert.equal(getHomeEnergyForDate(entries, "2026-01-15")?.emissionsKgCo2e, 1);
  assert.equal(getHomeEnergyForDate(entries, "2026-02-05")?.emissionsKgCo2e, 2);
  assert.equal(getHomeEnergyForDate(entries, "2026-02-09")?.emissionsKgCo2e, 1);
  assert.equal(getHomeEnergyForDate(entries, "2026-02-10")?.emissionsKgCo2e, 2);
});

test("rejects a period without a positive energy quantity or with an invalid household size", () => {
  assert.throws(
    () => calculateHomeEnergy({
      electricityKwh: 0,
      electricityFactorKgCo2e: 0.276,
      heatingKwh: 0,
      heatingFactorKgCo2e: null,
      householdMembers: 2,
      periodStart: "2026-03-01",
      periodEnd: "2026-03-31",
    }),
    /greater than zero/,
  );
  assert.throws(
    () => calculateHomeEnergy({
      electricityKwh: 120,
      electricityFactorKgCo2e: 0.276,
      heatingKwh: 0,
      heatingFactorKgCo2e: null,
      householdMembers: 0,
      periodStart: "2026-03-01",
      periodEnd: "2026-03-31",
    }),
    /household size/,
  );
});
