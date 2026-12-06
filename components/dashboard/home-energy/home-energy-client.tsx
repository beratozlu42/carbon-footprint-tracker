"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  calculateHomeEnergy,
  getHomeEnergyForDate,
  getLastCompletedPeriod,
  type HomeEnergyEntry,
  type HomeEnergyPeriodType,
} from "@/lib/carbon/home-energy";
import { saveHomeEnergyEntry } from "@/services/dashboard/home-energy-actions";
import type { HomeEnergyFactor } from "@/services/dashboard/home-energy-service";

type Props = {
  today: string;
  factors: HomeEnergyFactor[];
  entries: HomeEnergyEntry[];
};

const fieldClass =
  "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30";

function factorValue(factors: HomeEnergyFactor[], factorId: string): number | null {
  return factors.find((factor) => factor.id === Number(factorId))?.factorKgCo2e ?? null;
}

function periodCalculation(entry: HomeEnergyEntry) {
  return calculateHomeEnergy({
    electricityKwh: entry.electricity_kwh,
    electricityFactorKgCo2e: entry.electricity_factor_kg_co2e,
    heatingKwh: entry.heating_kwh,
    heatingFactorKgCo2e: entry.heating_factor_kg_co2e,
    householdMembers: entry.household_members,
    periodStart: entry.period_start,
    periodEnd: entry.period_end,
  });
}

function formatPeriod(start: string, end: string): string {
  return `${new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${start}T00:00:00.000Z`))} – ${new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${end}T00:00:00.000Z`))}`;
}

export default function HomeEnergyClient({ today, factors, entries }: Props) {
  const router = useRouter();
  const [periodType, setPeriodType] = useState<HomeEnergyPeriodType>("monthly");
  const latestEntry = entries.length ? entries[entries.length - 1] : null;
  const periods = useMemo(() => {
    const asOfDate = new Date(`${today}T00:00:00.000Z`);
    return {
      monthly: getLastCompletedPeriod("monthly", asOfDate),
      weekly: getLastCompletedPeriod("weekly", asOfDate),
    };
  }, [today]);
  const initialPeriodEntry = entries
    .filter((entry) =>
      entry.period_start === periods.monthly.start && entry.period_end === periods.monthly.end,
    )
    .slice(-1)[0] ?? null;
  const defaultElectricityFactor = factors.find((factor) => factor.name === "Electricity (EU mix)") ?? factors[0];
  const defaultHeatingFactor = factors.find((factor) => factor.name === "Natural gas heating") ?? factors[0];
  const [householdMembers, setHouseholdMembers] = useState(String(latestEntry?.household_members ?? 1));
  const [electricityKwh, setElectricityKwh] = useState(
    initialPeriodEntry ? String(initialPeriodEntry.electricity_kwh) : "",
  );
  const [electricityFactorId, setElectricityFactorId] = useState(
    String(initialPeriodEntry?.electricity_factor_id ?? defaultElectricityFactor?.id ?? ""),
  );
  const [heatingKwh, setHeatingKwh] = useState(
    initialPeriodEntry && initialPeriodEntry.heating_kwh > 0 ? String(initialPeriodEntry.heating_kwh) : "",
  );
  const [heatingFactorId, setHeatingFactorId] = useState(
    String(initialPeriodEntry?.heating_factor_id ?? defaultHeatingFactor?.id ?? ""),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const period = periods[periodType];
  const calculation = useMemo(() => {
    if (!electricityKwh.trim() && !heatingKwh.trim()) return null;
    try {
      return calculateHomeEnergy({
        electricityKwh: electricityKwh.trim() ? Number(electricityKwh) : 0,
        electricityFactorKgCo2e: factorValue(factors, electricityFactorId),
        heatingKwh: heatingKwh.trim() ? Number(heatingKwh) : 0,
        heatingFactorKgCo2e: factorValue(factors, heatingFactorId),
        householdMembers: Number(householdMembers),
        periodStart: period.start,
        periodEnd: period.end,
      });
    } catch {
      return null;
    }
  }, [electricityKwh, electricityFactorId, factors, heatingKwh, heatingFactorId, householdMembers, period]);

  const loadLatestEstimate = () => {
    if (!latestEntry) return;
    setPeriodType(latestEntry.period_type);
    setHouseholdMembers(String(latestEntry.household_members));
    setElectricityKwh(String(latestEntry.electricity_kwh));
    setElectricityFactorId(String(latestEntry.electricity_factor_id ?? defaultElectricityFactor?.id ?? ""));
    setHeatingKwh(latestEntry.heating_kwh > 0 ? String(latestEntry.heating_kwh) : "");
    setHeatingFactorId(String(latestEntry.heating_factor_id ?? defaultHeatingFactor?.id ?? ""));
    setError(null);
    setMessage(null);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (!calculation) {
      setError("Enter valid usage and household details to calculate your estimate.");
      return;
    }

    setIsSaving(true);
    try {
      const result = await saveHomeEnergyEntry({
        periodType,
        periodStart: period.start,
        periodEnd: period.end,
        householdMembers: Number(householdMembers),
        electricityKwh: electricityKwh.trim() ? Number(electricityKwh) : 0,
        electricityFactorId: electricityFactorId ? Number(electricityFactorId) : null,
        heatingKwh: heatingKwh.trim() ? Number(heatingKwh) : 0,
        heatingFactorId: heatingFactorId ? Number(heatingFactorId) : null,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Home Energy estimate saved and included in your dashboard.");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not save your Home Energy estimate.");
    } finally {
      setIsSaving(false);
    }
  };

  const recurring = latestEntry ? periodCalculation(latestEntry) : null;
  const recurringDateValue = latestEntry
    ? getHomeEnergyForDate(entries, today)?.emissionsKgCo2e ?? recurring?.personDailyEmissionsKgCo2e ?? 0
    : null;

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 lg:py-12">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">Home Energy</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Track your home energy by period
        </h1>
        <p className="mt-3 text-base leading-7 text-zinc-600">
          Add household electricity and heating once a week or month. We calculate your share, spread it across the period, and carry the daily estimate forward until you update it.
        </p>
      </header>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-zinc-900">Home Energy usage</h2>
          <form onSubmit={submit} className="mt-5 space-y-5">
            <label className="block text-sm font-medium text-zinc-700">
              Period
              <select
                value={periodType}
                onChange={(event) => {
                  const nextType = event.target.value as HomeEnergyPeriodType;
                  const nextPeriod = periods[nextType];
                  const matchingEntry = entries
                    .filter((entry) =>
                      entry.period_start === nextPeriod.start && entry.period_end === nextPeriod.end,
                    )
                    .slice(-1)[0] ?? null;
                  setPeriodType(nextType);
                  setHouseholdMembers(String(matchingEntry?.household_members ?? latestEntry?.household_members ?? 1));
                  setElectricityKwh(matchingEntry ? String(matchingEntry.electricity_kwh) : "");
                  setElectricityFactorId(String(matchingEntry?.electricity_factor_id ?? defaultElectricityFactor?.id ?? ""));
                  setHeatingKwh(matchingEntry && matchingEntry.heating_kwh > 0 ? String(matchingEntry.heating_kwh) : "");
                  setHeatingFactorId(String(matchingEntry?.heating_factor_id ?? defaultHeatingFactor?.id ?? ""));
                  setError(null);
                }}
                className={fieldClass}
                disabled={isSaving}
              >
                <option value="monthly">Monthly (recommended)</option>
                <option value="weekly">Weekly</option>
              </select>
              <span className="mt-1 block text-xs font-normal text-zinc-500">
                {periodType === "monthly" ? "Last complete month" : "Last complete week"} · {formatPeriod(period.start, period.end)}
              </span>
            </label>

            <label className="block text-sm font-medium text-zinc-700">
              Household members
              <input
                type="number"
                min="1"
                max="1000"
                step="1"
                value={householdMembers}
                onChange={(event) => setHouseholdMembers(event.target.value)}
                className={fieldClass}
                required
              />
              <span className="mt-1 block text-xs font-normal text-zinc-500">
                Shared household emissions are divided equally among members.
              </span>
            </label>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-zinc-700">
                Electricity usage (kWh)
                <input
                  type="number"
                  min="0"
                  max="99999999.9999"
                  step="any"
                  inputMode="decimal"
                  value={electricityKwh}
                  onChange={(event) => setElectricityKwh(event.target.value)}
                  className={fieldClass}
                  placeholder="e.g. 120"
                  required
                />
              </label>
              <label className="block text-sm font-medium text-zinc-700">
                Electricity factor
                <select
                  value={electricityFactorId}
                  onChange={(event) => setElectricityFactorId(event.target.value)}
                  className={fieldClass}
                  required={Number(electricityKwh) > 0}
                >
                  {factors.map((factor) => (
                    <option key={factor.id} value={factor.id}>{factor.name} ({factor.unit})</option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-zinc-700">
                Heating / gas usage (kWh, optional)
                <input
                  type="number"
                  min="0"
                  max="99999999.9999"
                  step="any"
                  inputMode="decimal"
                  value={heatingKwh}
                  onChange={(event) => setHeatingKwh(event.target.value)}
                  className={fieldClass}
                  placeholder="Leave blank if not applicable"
                />
              </label>
              <label className="block text-sm font-medium text-zinc-700">
                Heating source
                <select
                  value={heatingFactorId}
                  onChange={(event) => setHeatingFactorId(event.target.value)}
                  className={fieldClass}
                  required={Number(heatingKwh) > 0}
                >
                  {factors.map((factor) => (
                    <option key={factor.id} value={factor.id}>{factor.name} ({factor.unit})</option>
                  ))}
                </select>
              </label>
            </div>

            {calculation && (
              <aside className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
                <p className="text-sm font-semibold text-emerald-950">
                  Household total: {calculation.householdPeriodEmissionsKgCo2e.toFixed(2)} kg CO₂e
                </p>
                <p className="mt-1 text-xs text-emerald-800">
                  Your equal share for this period
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-900">
                  {calculation.personPeriodEmissionsKgCo2e.toFixed(2)} kg CO₂e
                </p>
                <p className="mt-1 text-sm text-emerald-800">
                  About {calculation.personDailyEmissionsKgCo2e.toFixed(2)} kg/day · {calculation.personWeeklyEmissionsKgCo2e.toFixed(2)} kg/week
                </p>
              </aside>
            )}

            {(error || message) && (
              <p role={error ? "alert" : "status"} className={`text-sm ${error ? "text-red-700" : "text-emerald-800"}`}>
                {error ?? message}
              </p>
            )}

            <button
              type="submit"
              disabled={isSaving || factors.length === 0 || !calculation}
              className="rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? "Saving…" : "Calculate and save"}
            </button>
            {factors.length === 0 && (
              <p className="text-sm text-amber-800">Home Energy factors are unavailable right now. Please try again later.</p>
            )}
          </form>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
            <h2 className="text-lg font-semibold text-zinc-900">Recurring estimate</h2>
            {latestEntry && recurring && recurringDateValue !== null ? (
              <>
                <p className="mt-3 text-3xl font-bold tabular-nums text-emerald-800">
                  {(recurringDateValue * 7).toFixed(2)} kg CO₂e/week
                </p>
                <p className="mt-2 text-sm leading-6 text-zinc-600">
                  Based on {formatPeriod(latestEntry.period_start, latestEntry.period_end)} and shared among {latestEntry.household_members} household {latestEntry.household_members === 1 ? "member" : "members"}. This estimate is used from your latest saved update until you change it.
                </p>
                <button
                  type="button"
                  onClick={loadLatestEstimate}
                  className="mt-3 mr-3 rounded-lg border border-emerald-700 px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  Edit this estimate
                </button>
              </>
            ) : (
              <p className="mt-2 text-sm leading-6 text-zinc-600">
                Save your first weekly or monthly reading to start a recurring estimate.
              </p>
            )}
            <Link href="/dashboard/check-in" className="mt-4 inline-flex text-sm font-semibold text-emerald-800 hover:text-emerald-950">
              View daily activity totals
            </Link>
          </section>

          {entries.length > 0 && (
            <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-lg font-semibold text-zinc-900">Saved periods</h2>
              <ul className="mt-3 divide-y divide-zinc-100">
                {[...entries].reverse().slice(0, 5).map((entry) => {
                  const savedCalculation = periodCalculation(entry);
                  return (
                    <li key={entry.id} className="py-3">
                      <p className="text-sm font-medium text-zinc-900">
                        {entry.period_type === "monthly" ? "Monthly" : "Weekly"} · {formatPeriod(entry.period_start, entry.period_end)}
                      </p>
                      <p className="mt-1 text-sm text-zinc-600">
                        {savedCalculation.personPeriodEmissionsKgCo2e.toFixed(2)} kg CO₂e · {savedCalculation.personWeeklyEmissionsKgCo2e.toFixed(2)} kg/week estimate
                      </p>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
