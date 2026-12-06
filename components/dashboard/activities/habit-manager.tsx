"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { categoryLabel } from "@/components/dashboard/constants";
import { archiveHabit, saveHabit, type HabitInput } from "@/services/dashboard/habit-actions";

type Factor = {
  id: number;
  category: string;
  name: string;
  unit: string;
  factor_kg_co2e: number;
  description: string | null;
  source: string | null;
  geographical_scope?: string | null;
  reference_year?: number | null;
  calculation_boundary?: string | null;
};

type Habit = {
  id: string;
  category: string;
  emission_factor_id: number | null;
  label: string;
  amount: number;
  frequency: string;
  active_days: number[];
  effective_from: string;
  factor_name: string | null;
  factor_unit: string | null;
  factor_kg_co2e: number | null;
  factor_source: string | null;
  factor_geographical_scope: string | null;
  factor_reference_year: number | null;
  factor_calculation_boundary: string | null;
};

type Props = { habits: Habit[]; factors: Factor[] };
type Frequency = "daily" | "weekdays" | "weekends" | "weekly" | "custom";

const weekdays = [
  { value: 1, label: "Mon" },
  { value: 2, label: "Tue" },
  { value: 3, label: "Wed" },
  { value: 4, label: "Thu" },
  { value: 5, label: "Fri" },
  { value: 6, label: "Sat" },
  { value: 7, label: "Sun" },
];

const fieldClass = "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900";
const formatFrequency = (frequency: string, activeDays: number[]) => {
  if (frequency === "daily") return "Every day";
  if (frequency === "weekdays") return "Weekdays";
  if (frequency === "weekends") return "Weekends";
  return activeDays.map((day) => weekdays.find((item) => item.value === day)?.label).filter(Boolean).join(", ");
};

export default function HabitManager({ habits, factors }: Props) {
  const router = useRouter();
  const [editing, setEditing] = useState<Habit | null>(null);
  const [category, setCategory] = useState("transport");
  const [factorId, setFactorId] = useState("");
  const [amount, setAmount] = useState("");
  const [frequency, setFrequency] = useState<Frequency>("daily");
  const [activeDays, setActiveDays] = useState<number[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingArchive, setPendingArchive] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const categoryFactors = factors.filter((factor) => factor.category === category && factor.category !== "energy");
  const availableCategories = [...new Set(factors.map((factor) => factor.category))]
    .filter((item) => item !== "energy");
  const selectedFactor = factors.find((factor) => factor.id === Number(factorId));
  const requiresDays = frequency === "weekly" || frequency === "custom";

  const reset = () => {
    setEditing(null);
    setCategory("transport");
    setFactorId("");
    setAmount("");
    setFrequency("daily");
    setActiveDays([]);
    setError(null);
  };

  const edit = (habit: Habit) => {
    setEditing(habit);
    setCategory(habit.category);
    setFactorId(habit.emission_factor_id ? String(habit.emission_factor_id) : "");
    setAmount(String(habit.amount));
    setFrequency(habit.frequency as Frequency);
    setActiveDays(habit.active_days);
    setError(null);
    setMessage(null);
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFactor) {
      setError("Choose an activity type.");
      return;
    }
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const input: HabitInput = {
        id: editing?.id,
        category,
        emissionFactorId: selectedFactor.id,
        amount: Number(amount),
        frequency,
        activeDays: requiresDays ? activeDays : [],
      };
      const result = await saveHabit(input);
      if (result.error) {
        setError(result.error);
        return;
      }
      reset();
      setMessage(editing ? "Routine updated. The new version starts tomorrow; earlier estimates remain unchanged." : "Routine saved. It starts tomorrow.");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not save this routine.");
    } finally {
      setIsSaving(false);
    }
  };

  const stopHabit = async (id: string) => {
    setPendingArchive(id);
    setError(null);
    setMessage(null);
    try {
      const result = await archiveHabit(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Routine will stop tomorrow. Previously saved activity records are unchanged.");
      if (editing?.id === id) reset();
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not stop this routine.");
    } finally {
      setPendingArchive(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 lg:py-12">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">Recurring routines</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">Your habits</h1>
        <p className="mt-3 text-base leading-7 text-zinc-600">
          Set a typical quantity and schedule once. A new or changed routine takes effect tomorrow, so prior activity records and estimates stay stable.
        </p>
      </header>

      <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-zinc-900">Active routines</h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">
            Scheduled routine estimates appear separately in the daily tracker. Manual activities add to them; use the routine controls to adjust a habit.
          </p>
          {habits.length === 0 ? (
            <p className="py-10 text-center text-sm text-zinc-500">No recurring routines yet. Add one to make daily tracking lighter.</p>
          ) : (
            <ul className="mt-4 divide-y divide-zinc-100">
              {habits.map((habit) => (
                <li key={habit.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div>
                    <p className="font-medium text-zinc-900">{habit.label}</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      {categoryLabel[habit.category] ?? habit.category} · {habit.amount} {habit.factor_unit ?? "unit"} · {formatFrequency(habit.frequency, habit.active_days)}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      Starts {habit.effective_from} · Source: {habit.factor_source || "Not recorded"} · Scope: {habit.factor_geographical_scope || "Not specified"} · Year: {habit.factor_reference_year ?? "Not specified"}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    {habit.category === "energy" ? (
                      <Link
                        href="/dashboard/energy"
                        className="rounded-md px-2 py-1 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                      >
                        Manage Home Energy
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => edit(habit)}
                        className="rounded-md px-2 py-1 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                      >
                        Edit
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={pendingArchive === habit.id}
                      onClick={() => stopHabit(habit.id)}
                      className="rounded-md px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {pendingArchive === habit.id ? "Stopping…" : "Stop"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
          <h2 className="text-xl font-semibold text-zinc-900">{editing ? "Update routine" : "Add a routine"}</h2>
          <form onSubmit={submit} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-zinc-700">
              Category
              <select value={category} onChange={(event) => { setCategory(event.target.value); setFactorId(""); }} className={fieldClass}>
                {availableCategories.map((item) => (
                  <option key={item} value={item}>{categoryLabel[item] ?? item}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-zinc-700">
              Activity type
              <select value={factorId} onChange={(event) => setFactorId(event.target.value)} className={fieldClass} required>
                <option value="">Choose an activity type</option>
                {categoryFactors.map((factor) => (
                  <option key={factor.id} value={factor.id}>{factor.name} (per {factor.unit})</option>
                ))}
              </select>
            </label>
            {selectedFactor && (
              <p className="rounded-lg bg-zinc-50 p-3 text-xs leading-5 text-zinc-600">
                {selectedFactor.description} Factor source: {selectedFactor.source?.trim() || "Not recorded"}.
                {" "}Scope: {selectedFactor.geographical_scope?.trim() || "Not specified"}.
                {" "}Reference year: {selectedFactor.reference_year ?? "Not specified"}.
                {selectedFactor.calculation_boundary ? ` Boundary: ${selectedFactor.calculation_boundary}.` : ""}
              </p>
            )}
            <label className="block text-sm font-medium text-zinc-700">
              Typical quantity{selectedFactor ? ` (${selectedFactor.unit})` : ""}
              <input
                type="number"
                min="0.0001"
                step="any"
                inputMode="decimal"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                className={fieldClass}
                required
              />
            </label>
            <label className="block text-sm font-medium text-zinc-700">
              Schedule
              <select value={frequency} onChange={(event) => { setFrequency(event.target.value as Frequency); setActiveDays([]); }} className={fieldClass}>
                <option value="daily">Every day</option>
                <option value="weekdays">Weekdays</option>
                <option value="weekends">Weekends</option>
                <option value="weekly">Once a week</option>
                <option value="custom">Selected weekdays</option>
              </select>
            </label>
            {requiresDays && (
              <fieldset>
                <legend className="text-sm font-medium text-zinc-700">
                  {frequency === "weekly" ? "Day of the week" : "Days of the week"}
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {weekdays.map((day) => {
                    const checked = activeDays.includes(day.value);
                    return (
                      <label key={day.value} className={`cursor-pointer rounded-lg border px-3 py-2 text-sm ${checked ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-zinc-300 text-zinc-600"}`}>
                        <input
                          type="checkbox"
                          className="sr-only"
                          checked={checked}
                          onChange={() => {
                            setActiveDays((current) => frequency === "weekly"
                              ? checked ? [] : [day.value]
                              : checked ? current.filter((value) => value !== day.value) : [...current, day.value].sort(),
                            );
                          }}
                        />
                        {day.label}
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}
            <p className="text-xs leading-5 text-zinc-500">
              In the daily tracker, Less means half the routine quantity, Normal means the configured quantity, More means 1.5× the quantity, and None means zero for that scheduled activity. These are transparent estimate presets, not measured amounts.
            </p>
            {(error || message) && <p role={error ? "alert" : "status"} className={`text-sm ${error ? "text-red-700" : "text-emerald-800"}`}>{error ?? message}</p>}
            <div className="flex gap-3">
              <button type="submit" disabled={isSaving || factors.length === 0} className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60">
                {isSaving ? "Saving…" : editing ? "Save version" : "Add routine"}
              </button>
              {editing && <button type="button" onClick={reset} className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50">Cancel</button>}
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}
