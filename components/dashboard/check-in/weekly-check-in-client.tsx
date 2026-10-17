"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { categoryLabel } from "@/components/dashboard/constants";
import type { WeeklyCheckInBaseline, WeeklyCheckInChoice } from "./types";

type Props = {
  baselineItems: WeeklyCheckInBaseline[];
  existingChoices: Record<string, WeeklyCheckInChoice>;
  hasExistingCheckIn: boolean;
  isPreviousWeekCheckIn: boolean;
  logDate: string;
  loadError: string | null;
};

const baseOptions: Array<{ value: WeeklyCheckInChoice; label: string; factor: number }> = [
  { value: "less", label: "Less than usual", factor: 0.5 },
  { value: "same", label: "Normal", factor: 1 },
  { value: "more", label: "More than usual", factor: 1.5 },
];

const noActivityCategories = new Set(["transport", "food", "travel", "shopping"]);

export default function WeeklyCheckInClient({
  baselineItems,
  existingChoices,
  hasExistingCheckIn,
  isPreviousWeekCheckIn,
  logDate,
  loadError,
}: Props) {
  const router = useRouter();
  const [choices, setChoices] = useState<Record<string, WeeklyCheckInChoice>>(() =>
    Object.fromEntries(baselineItems.map((item) => [item.category, existingChoices[item.category] ?? "same"])),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const estimatedTotal = baselineItems.reduce((total, item) => {
    const choice = choices[item.category] ?? "same";
    const multiplier = choice === "none" ? 0 : baseOptions.find((option) => option.value === choice)?.factor ?? 1;
    return total + item.weeklyAmount * multiplier * item.factorKgCo2e;
  }, 0);
  const resultStyles =
    estimatedTotal <= 100
      ? {
        panel: "bg-emerald-600 text-white shadow-emerald-600/20",
        label: "text-emerald-100",
        unit: "text-emerald-100",
        border: "border-white/20",
        description: "text-emerald-50",
        icon: "🌱",
      }
      : estimatedTotal <= 250
        ? {
          panel: "border border-zinc-200 bg-white text-zinc-900 shadow-zinc-900/5",
          label: "text-emerald-700",
          unit: "text-zinc-500",
          border: "border-zinc-200",
          description: "text-zinc-600",
          icon: "🌿",
        }
        : {
          panel: "bg-red-600 text-white shadow-red-600/20",
          label: "text-red-100",
          unit: "text-red-100",
          border: "border-white/20",
          description: "text-red-50",
          icon: "🪾",
        };

  const saveCheckIn = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: saveError } = await supabase.rpc("save_weekly_checkin", {
        p_log_date: logDate,
        p_selections: baselineItems.map((item) => ({
          category: item.category,
          choice: choices[item.category] ?? "same",
        })),
      });

      if (saveError) {
        setError(saveError.message);
      } else {
        router.replace("/dashboard");
        router.refresh();
      }
    } catch {
      setError("We could not save your check-in. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  if (loadError || baselineItems.length === 0) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-12 lg:py-20">
        <section className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
          {loadError ? "We could not load your assessment baseline." : "Your assessment does not have any activity categories yet."}
          <Link href="/dashboard" className="ml-2 font-semibold underline">Return to dashboard</Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-6 py-6 lg:py-10">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">Weekly check-in</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          {hasExistingCheckIn ? "Edit your last check-in" : "What did you do this week?"}
        </h1>
        <p className="mt-4 text-base leading-7 text-zinc-600">
          {hasExistingCheckIn
            ? isPreviousWeekCheckIn
              ? "Update the responses saved for your previous week."
              : "Update the responses saved for this week."
            : "Compare this week with your typical week."} Estimates use half your weekly baseline for “Less,” the full baseline for “Normal,” and one-and-a-half times for “More.”
        </p>
      </div>

      {hasExistingCheckIn && (
        <p className="mt-6 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
          Your saved check-in is loaded. Saving again will update it.
        </p>
      )}

      <form onSubmit={saveCheckIn} className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <section className="rounded-2xl border border-zinc-200 bg-white/85 p-6 shadow-sm sm:p-8">
          <div className="border-b border-zinc-100 pb-5">
            <h2 className="text-xl font-semibold text-zinc-900">Your weekly check-in</h2>
            <p className="mt-1 text-sm text-zinc-500">Choose the activity level that best describes each category.</p>
          </div>

          <div className="mt-6 space-y-5">
            {baselineItems.map((item) => {
              const options = noActivityCategories.has(item.category)
                ? [...baseOptions, { value: "none" as const, label: "None", factor: 0 }]
                : baseOptions;

              return (
                <fieldset key={item.category} className="rounded-xl border border-zinc-200 bg-white p-5 shadow-sm">
                  <legend className="px-1 text-base font-semibold text-zinc-900">
                    {categoryLabel[item.category] ?? item.category}
                  </legend>
                  <p className="mt-1 text-sm text-zinc-600">
                    {item.label} · Typical week: {item.weeklyAmount.toFixed(2)} {item.unit}
                  </p>
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4" role="group" aria-label={`${item.category} activity level`}>
                    {options.map((option) => {
                      const selected = (choices[item.category] ?? "same") === option.value;
                      return (
                        <button
                          key={option.value}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setChoices((current) => ({ ...current, [item.category]: option.value }))}
                          className={`min-h-11 rounded-lg border px-3 py-2 text-sm font-medium transition ${selected ? "border-emerald-700 bg-emerald-700 text-white" : "border-zinc-300 bg-white text-zinc-700 hover:border-emerald-500"}`}
                        >
                          {option.label}
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              );
            })}
          </div>
        </section>

        <div className="space-y-6 lg:sticky lg:top-24">
          <aside className={`rounded-2xl p-6 shadow-xl transition-colors duration-300 sm:p-8 ${resultStyles.panel}`}>
            <p className={`text-sm font-medium ${resultStyles.label}`}>
              Estimated {isPreviousWeekCheckIn ? "previous week" : "weekly footprint"}
            </p>
            <div className="flex items-baseline justify-between gap-2">
              <p className="mt-4 text-5xl font-bold tabular-nums">{estimatedTotal.toFixed(1)}</p>
              <span aria-hidden="true" className="rounded-full bg-white p-2 text-4xl">{resultStyles.icon}</span>
            </div>
            <p className={`mt-1 text-sm ${resultStyles.unit}`}>kg CO₂e</p>
            <div className={`mt-8 border-t pt-6 ${resultStyles.border}`}>
              <p className={`text-sm leading-6 ${resultStyles.description}`}>
                This estimate reflects your selected activity levels against your typical weekly baseline.
              </p>
            </div>
          </aside>

          <aside className="">
            <button
              type="submit"
              disabled={isSaving}
              className="w-full rounded-lg bg-emerald-600 px-4 py-3 text-center text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
            >
              {isSaving ? "Saving…" : hasExistingCheckIn ? "Update check-in" : "Save this week's check-in"}
            </button>
            {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
          </aside>
        </div>
      </form>
    </div>
  );
}