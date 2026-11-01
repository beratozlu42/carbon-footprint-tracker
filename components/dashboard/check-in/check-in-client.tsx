"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { categoryLabel } from "@/components/dashboard/constants";
import { WIZARD_STEPS } from "../wizard/constants";
import type { WizardChoice } from "../wizard/types";
import type { CheckInBaseline, CheckInFactor, CheckInSelection } from "./types";
import type { CheckInFrequency } from "@/lib/user-preferences";

type Props = {
  baselineItems: CheckInBaseline[];
  emissionFactors: CheckInFactor[];
  existingSelections: Partial<Record<CheckInBaseline["category"], CheckInSelection>>;
  hasExistingCheckIn: boolean;
  isPreviousPeriodCheckIn: boolean;
  logDate: string;
  loadError: string | null;
  checkInFrequency: CheckInFrequency;
};

const categoryOrder = ["transport", "energy", "food", "travel", "shopping"];

function isCustomSelection(choiceId: string, options: WizardChoice[]): boolean {
  return choiceId === "custom" || !options.some((option) => option.id === choiceId);
}

export default function CheckInClient({
  baselineItems,
  emissionFactors,
  existingSelections,
  hasExistingCheckIn,
  isPreviousPeriodCheckIn,
  logDate,
  loadError,
  checkInFrequency,
}: Props) {
  const router = useRouter();
  const [selections, setSelections] = useState(existingSelections);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const orderedBaselineItems = [...baselineItems].sort(
    (first, second) => categoryOrder.indexOf(first.category) - categoryOrder.indexOf(second.category),
  );
  const currentItem = orderedBaselineItems[currentStepIndex];
  const currentSelection = currentItem ? selections[currentItem.category] : undefined;
  const currentFactors = emissionFactors.filter((factor) => factor.category === currentItem?.category);
  const currentStepChoices = WIZARD_STEPS.find((step) => step.id === currentItem?.category)?.choices ?? [];
  const isLastStep = currentStepIndex === orderedBaselineItems.length - 1;
  const periodLabel = checkInFrequency === "daily" ? "day" : "week";
  const cadenceLabel = checkInFrequency === "daily" ? "daily" : "weekly";
  const currentPeriodPhrase = checkInFrequency === "daily" ? "today" : "this week";
  const previousPeriodPhrase = checkInFrequency === "daily" ? "the previous day" : "your previous week";
  const baselineAmount = (item: CheckInBaseline) =>
    checkInFrequency === "daily" ? item.weeklyAmount / 7 : item.weeklyAmount;
  const progress = orderedBaselineItems.length
    ? ((currentStepIndex + 1) / orderedBaselineItems.length) * 100
    : 0;
  const currentSelectionIsValid = Boolean(
    currentItem &&
    currentSelection?.emissionFactorId &&
    emissionFactors.some((factor) => factor.id === currentSelection.emissionFactorId && factor.category === currentItem.category) &&
    currentSelection.amount.trim() !== "" &&
    Number.isFinite(Number(currentSelection.amount)) &&
    Number(currentSelection.amount) >= 0,
  );

  const estimatedTotal = orderedBaselineItems.reduce((total, item) => {
    const selection = selections[item.category];
    const factor = emissionFactors.find((option) => option.id === selection?.emissionFactorId);
    const amount = selection ? Number(selection.amount) : baselineAmount(item);
    return total + amount * (factor?.factorKgCo2e ?? item.factorKgCo2e);
  }, 0);
  const lowEmissionThreshold = checkInFrequency === "daily" ? 100 / 7 : 100;
  const moderateEmissionThreshold = checkInFrequency === "daily" ? 250 / 7 : 250;
  const resultStyles =
    estimatedTotal <= lowEmissionThreshold
      ? {
        panel: "bg-emerald-600 text-white shadow-emerald-600/20",
        label: "text-emerald-100",
        unit: "text-emerald-100",
        border: "border-white/20",
        description: "text-emerald-50",
        icon: "🌱",
      }
      : estimatedTotal <= moderateEmissionThreshold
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
    if (!validateSelections()) return;

    setIsSaving(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: saveError } = await supabase.rpc("save_activity_checkin", {
        p_log_date: logDate,
        p_frequency: checkInFrequency,
        p_selections: orderedBaselineItems.map((item) => ({
          category: item.category,
          choice_id: selections[item.category]?.choiceId,
          emission_factor_id: selections[item.category]?.emissionFactorId,
          amount: Number(selections[item.category]?.amount),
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

  const updateCurrentSelection = (updates: Partial<CheckInSelection>) => {
    if (!currentItem) return;

    setSelections((current) => ({
      ...current,
      [currentItem.category]: {
        choiceId: "custom",
        emissionFactorId: currentItem.emissionFactorId ?? currentFactors[0]?.id ?? null,
        amount: String(baselineAmount(currentItem)),
        ...current[currentItem.category],
        ...updates,
      },
    }));
    setError(null);
  };

  const selectChoice = (choice: WizardChoice) => {
    if (!currentItem) return;

    if (choice.isCustom) {
      updateCurrentSelection({ choiceId: "custom" });
      return;
    }

    const factor = emissionFactors.find(
      (option) => option.category === currentItem.category && option.name === choice.factorName,
    );
    if (!factor) {
      setError(`The emission factor for “${choice.label}” is unavailable.`);
      return;
    }

    setSelections((current) => ({
      ...current,
      [currentItem.category]: {
        choiceId: choice.id,
        emissionFactorId: factor.id,
        amount: String(checkInFrequency === "daily" ? choice.estimatedQuantity / 7 : choice.estimatedQuantity),
      },
    }));
    setError(null);
  };

  const goToNextStep = () => {
    if (!currentSelectionIsValid) {
      setError(`Choose an option and enter a valid ${periodLabel} amount to continue.`);
      return;
    }

    setError(null);
    setCurrentStepIndex((step) => Math.min(step + 1, orderedBaselineItems.length - 1));
  };

  const validateSelections = () => {
    const invalidIndex = orderedBaselineItems.findIndex((item) => {
      const selection = selections[item.category];
      return !selection ||
        !selection.emissionFactorId ||
        !emissionFactors.some((factor) => factor.id === selection.emissionFactorId && factor.category === item.category) ||
        selection.amount.trim() === "" ||
        !Number.isFinite(Number(selection.amount)) ||
        Number(selection.amount) < 0;
    });

    if (invalidIndex >= 0) {
      setCurrentStepIndex(invalidIndex);
      setError(`Choose an option and enter a valid ${periodLabel} amount before saving.`);
      return false;
    }

    return true;
  };

  const goToPreviousStep = () => {
    setError(null);
    setCurrentStepIndex((step) => Math.max(step - 1, 0));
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
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">{checkInFrequency === "daily" ? "Daily check-in" : "Weekly check-in"}</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          {hasExistingCheckIn ? "Edit your last check-in" : checkInFrequency === "daily" ? "What did you do today?" : "What did you do this week?"}
        </h1>
        <p className="mt-4 text-base leading-7 text-zinc-600">
          {hasExistingCheckIn
            ? isPreviousPeriodCheckIn
              ? `Update the responses saved for ${previousPeriodPhrase}.`
              : `Update the responses saved for ${currentPeriodPhrase}.`
            : `Choose a category-specific pattern or enter your own ${periodLabel} amount and emission factor.`}
        </p>
      </div>

      {hasExistingCheckIn && (
        <p className="mt-6 rounded-lg border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
          Your saved check-in is loaded. Saving again will update it.
        </p>
      )}

      <form onSubmit={saveCheckIn} className="mt-8 grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <section className="rounded-2xl border border-zinc-200 bg-white/85 p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-5">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">
                {currentItem ? categoryLabel[currentItem.category] ?? currentItem.category : "Check-in"}
              </h2>
              <p className="mt-1 text-sm text-zinc-500">
              {currentItem?.label} · Typical {periodLabel}: {currentItem ? baselineAmount(currentItem).toFixed(2) : "0.00"} {currentItem?.unit}
              </p>
            </div>
            <span className="shrink-0 text-sm font-medium tabular-nums text-zinc-500">
              {currentStepIndex + 1} / {orderedBaselineItems.length}
            </span>
          </div>

          <div className="mt-5 h-1.5 overflow-hidden rounded-full bg-zinc-100" role="progressbar" aria-valuenow={currentStepIndex + 1} aria-valuemin={1} aria-valuemax={orderedBaselineItems.length} aria-label={`${checkInFrequency === "daily" ? "Daily" : "Weekly"} check-in progress`}>
            <div className="h-full rounded-full bg-emerald-600 transition-[width] duration-300" style={{ width: `${progress}%` }} />
          </div>

          {currentItem && (
            <>
              <fieldset className="mt-8">
                <legend className="text-sm font-medium text-zinc-700">
                  Choose the option that best describes {checkInFrequency === "daily" ? "today" : "this week"}.
                </legend>
                <div className="mt-4 grid gap-3 sm:grid-cols-2" role="group" aria-label={`${currentItem.category} activity pattern`}>
                  {currentStepChoices.map((choice) => {
                    const factor = choice.isCustom
                      ? null
                      : emissionFactors.find((option) => option.category === currentItem.category && option.name === choice.factorName);
                    const isLegacyCustom = choice.isCustom && Boolean(currentSelection) &&
                      !currentStepChoices.some((option) => option.id === currentSelection?.choiceId);
                    const selected = currentSelection?.choiceId === choice.id || isLegacyCustom;

                    return (
                      <button
                        key={choice.id}
                        type="button"
                        aria-pressed={selected}
                        disabled={!choice.isCustom && !factor}
                        onClick={() => selectChoice(choice)}
                        className={`min-h-24 rounded-lg border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-50 ${selected ? "border-emerald-700 bg-emerald-50 ring-1 ring-emerald-700" : "border-zinc-300 bg-white hover:border-emerald-500"}`}
                      >
                        <span className="block text-sm font-semibold text-zinc-900">{choice.label}</span>
                        <span className="mt-1 block text-xs leading-5 text-zinc-600">{choice.description}</span>
                        {!choice.isCustom && factor && (
                          <span className="mt-2 block text-xs font-medium text-emerald-800">
                            {checkInFrequency === "daily" ? (choice.estimatedQuantity / 7).toFixed(2) : choice.estimatedQuantity} {factor.unit} · {factor.name}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </fieldset>

              {currentSelection && (
                <div className="mt-6 grid gap-4 border-t border-zinc-100 pt-5 sm:grid-cols-2">
                  {isCustomSelection(currentSelection.choiceId, currentStepChoices) ? (
                    <label className="block">
                      <span className="mb-1 block text-sm font-medium text-zinc-700">Emission factor</span>
                      <select
                        value={currentSelection.emissionFactorId?.toString() ?? ""}
                        onChange={(event) => updateCurrentSelection({ emissionFactorId: event.target.value ? Number(event.target.value) : null })}
                        className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
                      >
                        <option value="">Choose an emission factor</option>
                        {currentFactors.map((factor) => (
                          <option key={factor.id} value={factor.id}>{factor.name} ({factor.unit})</option>
                        ))}
                      </select>
                    </label>
                  ) : (
                    <div className="text-sm text-zinc-600">
                      <span className="block text-xs font-medium uppercase tracking-wide text-zinc-500">Selected factor</span>
                      <span className="mt-1 block font-medium text-zinc-900">
                        {emissionFactors.find((factor) => factor.id === currentSelection.emissionFactorId)?.name}
                      </span>
                    </div>
                  )}
                  <label className="block">
                    <span className="mb-1 block text-sm font-medium text-zinc-700">
                      Weekly amount ({emissionFactors.find((factor) => factor.id === currentSelection.emissionFactorId)?.unit ?? currentItem.unit})
                    </span>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      inputMode="decimal"
                      value={currentSelection.amount}
                      onChange={(event) => updateCurrentSelection({ amount: event.target.value })}
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
                    />
                  </label>
                </div>
              )}
            </>
          )}
        </section>

        <div className="space-y-6 lg:sticky lg:top-24">
          <aside className={`rounded-2xl p-6 shadow-xl transition-colors duration-300 sm:p-8 ${resultStyles.panel}`}>
            <p className={`text-sm font-medium ${resultStyles.label}`}>
              Estimated {isPreviousPeriodCheckIn ? `${previousPeriodPhrase} estimate` : `${cadenceLabel} footprint`}
            </p>
            <div className="flex items-baseline justify-between gap-2">
              <p className="mt-4 text-5xl font-bold tabular-nums">{estimatedTotal.toFixed(1)}</p>
              <span aria-hidden="true" className="rounded-full bg-white p-2 text-4xl">{resultStyles.icon}</span>
            </div>
            <p className={`mt-1 text-sm ${resultStyles.unit}`}>kg CO₂e</p>
            <div className={`mt-8 border-t pt-6 ${resultStyles.border}`}>
              <p className={`text-sm leading-6 ${resultStyles.description}`}>
                This estimate reflects your selected activity levels against your typical {periodLabel} baseline.
              </p>
            </div>
          </aside>

          <aside className="rounded-xl border border-zinc-200 bg-white p-4 shadow-sm">
            <div className="mb-4 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={goToPreviousStep}
                disabled={currentStepIndex === 0 || isSaving}
                className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Back
              </button>
              {isLastStep ? (
                <button
                  type="submit"
                  disabled={isSaving || !currentSelectionIsValid}
                  className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
                >
                  {isSaving ? "Saving…" : hasExistingCheckIn ? "Update check-in" : "Save check-in"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={goToNextStep}
                  disabled={isSaving}
                  className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-wait disabled:opacity-60"
                >
                  Next
                </button>
              )}
            </div>
            <p className="text-xs leading-5 text-zinc-500">
              Unanswered categories use their baseline estimate until selected.
            </p>
            {error && <p role="alert" className="mt-4 text-sm text-red-700">{error}</p>}
          </aside>
        </div>
      </form>
    </div>
  );
}