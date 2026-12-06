"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, X } from "lucide-react";
import { categoryLabel } from "@/components/dashboard/constants";
import type { ResolvedActivityProposal } from "@/lib/ai/activity-extraction";
import { canConfirmReviewActivities, isReviewActivityReady } from "@/lib/ai/activity-review";
import { convertMassQuantity } from "@/lib/carbon/units";
import { extractActivitiesWithGemini } from "@/services/dashboard/ai-activity-actions";
import { deleteActivity, saveActivity } from "@/services/dashboard/activity-actions";
import { saveHabitAdjustment } from "@/services/dashboard/habit-actions";

type Factor = {
  id: number;
  category: string;
  name: string;
  unit: string;
  factorKgCo2e: number;
  description: string | null;
  source: string | null;
  geographicalScope: string | null;
  referenceYear: number | null;
  calculationBoundary: string | null;
};

type Activity = {
  id: string;
  category: string;
  emission_factor_id: number | null;
  label: string;
  amount: number;
  unit: string;
  factor_kg_co2e: number;
  emissions_kg_co2e: number;
  entry_mode: string;
  notes: string | null;
  input_details: {
    factor?: {
      source?: string | null;
      geographical_scope?: string | null;
      reference_year?: number | null;
      calculation_boundary?: string | null;
    };
  } | null;
};

type Habit = {
  id: string;
  category: string;
  emissionFactorId: number | null;
  label: string;
  amount: number;
  unit: string | null;
  factorKgCo2e: number | null;
  source: string | null;
  geographicalScope: string | null;
  referenceYear: number | null;
  calculationBoundary: string | null;
  adjustment: {
    level: string;
    amount: number;
    emissionsKgCo2e: number;
  } | null;
};

type Props = {
  date: string;
  today: string;
  factors: Factor[];
  activities: Activity[];
  habits: Habit[];
  homeEnergy: {
    emissionsKgCo2e: number;
    periodStart: string;
    periodEnd: string;
    householdMembers: number;
  } | null;
};

type AiProposal = ResolvedActivityProposal & {
  draftId: string;
  selectedFactorId: string;
  quantityInput: string;
  quantityInputUnit: string;
};

const categoryOrder = ["transport", "food", "energy", "travel", "shopping"] as const;
const inputClassName =
  "mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30";

function shiftDate(value: string, days: number): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function dateLabel(value: string): string {
  return new Intl.DateTimeFormat("en", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export default function ActivityTracker({ date, today, factors, activities, habits, homeEnergy }: Props) {
  const router = useRouter();
  const availableCategories = useMemo(
    () => categoryOrder.filter((category) =>
      category !== "energy" && factors.some((factor) => factor.category === category),
    ),
    [factors],
  );
  const [editing, setEditing] = useState<Activity | null>(null);
  const aiDialogRef = useRef<HTMLDialogElement>(null);
  const [selectedCategory, setSelectedCategory] = useState(availableCategories[0] ?? "transport");
  const [factorId, setFactorId] = useState("");
  const [amount, setAmount] = useState("");
  const [amountUnit, setAmountUnit] = useState("g");
  const [confirmAdditionalEntry, setConfirmAdditionalEntry] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [pendingAdjustment, setPendingAdjustment] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isAiOpen, setIsAiOpen] = useState(false);
  const [aiDescription, setAiDescription] = useState("");
  const [acknowledgedGoogleProcessing, setAcknowledgedGoogleProcessing] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMessage, setAiMessage] = useState<string | null>(null);
  const [aiSavedMessage, setAiSavedMessage] = useState<string | null>(null);
  const [aiProposals, setAiProposals] = useState<AiProposal[]>([]);
  const [confirmAiRoutineAddition, setConfirmAiRoutineAddition] = useState(false);
  const [isConfirmingAi, setIsConfirmingAi] = useState(false);

  useEffect(() => {
    const dialog = aiDialogRef.current;
    if (!dialog) return;

    if (isAiOpen && !dialog.open) dialog.showModal();
    if (!isAiOpen && dialog.open) dialog.close();
  }, [isAiOpen]);

  const categoryFactors = factors.filter((factor) => factor.category === selectedCategory);
  const selectedFactor = factors.find((factor) => factor.id === Number(factorId));
  const matchesScheduledHabit = Boolean(selectedFactor && habits.some(
    (habit) => habit.category === selectedCategory && habit.emissionFactorId === selectedFactor.id,
  ));
  const hasMissingRoutineFactor = habits.some((habit) => habit.factorKgCo2e === null);
  const manualTotal = activities.reduce((sum, activity) => sum + activity.emissions_kg_co2e, 0);
  const routineTotal = habits.reduce((sum, habit) => {
    if (habit.adjustment) return sum + habit.adjustment.emissionsKgCo2e;
    return sum + (habit.factorKgCo2e === null ? 0 : habit.amount * habit.factorKgCo2e);
  }, 0);
  const dailyTotal = manualTotal + routineTotal + (homeEnergy?.emissionsKgCo2e ?? 0);
  const aiIncludesHomeEnergy = aiProposals.some((proposal) => {
    const factor = factors.find((item) => item.id === Number(proposal.selectedFactorId));
    return factor?.category === "energy";
  });
  const aiProposalsReady = canConfirmReviewActivities(aiProposals, factors) && !aiIncludesHomeEnergy;
  const aiIncludesScheduledRoutine = aiProposals.some((proposal) => {
    const factor = factors.find((item) => item.id === Number(proposal.selectedFactorId));
    return factor && habits.some(
      (habit) => habit.category === factor.category && habit.emissionFactorId === factor.id,
    );
  });

  const resetForm = () => {
    setEditing(null);
    setSelectedCategory(availableCategories[0] ?? "transport");
    setFactorId("");
    setAmount("");
    setAmountUnit("g");
    setConfirmAdditionalEntry(false);
    setError(null);
  };

  const startEditing = (activity: Activity) => {
    setEditing(activity);
    const activityCategory = categoryOrder.find((category) => category === activity.category);
    setSelectedCategory(activityCategory ?? availableCategories[0] ?? "transport");
    setFactorId(activity.emission_factor_id ? String(activity.emission_factor_id) : "");
    setAmount(String(activity.amount));
    setAmountUnit(activity.unit);
    setConfirmAdditionalEntry(false);
    setError(null);
    setMessage(null);
  };

  const submitActivity = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedFactor) {
      setError("Choose an activity type.");
      return;
    }

    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const amountInFactorUnit = selectedFactor.unit === "kg"
        ? convertMassQuantity(Number(amount), amountUnit, selectedFactor.unit)
        : amountUnit === selectedFactor.unit
          ? Number(amount)
          : null;
      if (amountInFactorUnit === null) {
        setError("Enter a valid quantity in the selected unit.");
        return;
      }

      const result = await saveActivity({
        id: editing?.id,
        category: selectedCategory,
        emissionFactorId: selectedFactor.id,
        amount: amountInFactorUnit,
        logDate: date,
      });
      if (result.error) {
        setError(result.error);
        return;
      }
      resetForm();
      setMessage(editing ? "Activity updated." : "Activity added.");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "We could not save this activity. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const removeActivity = async (id: string) => {
    setPendingDelete(id);
    setError(null);
    setMessage(null);
    try {
      const result = await deleteActivity(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Activity deleted.");
      if (editing?.id === id) resetForm();
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "We could not delete this activity. Please try again.");
    } finally {
      setPendingDelete(null);
    }
  };

  const adjustHabit = async (habitId: string, level: "less" | "normal" | "more" | "none") => {
    setPendingAdjustment(habitId);
    setError(null);
    setMessage(null);
    try {
      const result = await saveHabitAdjustment(habitId, date, level);
      if (result.error) {
        setError(result.error);
        return;
      }
      setMessage("Routine adjustment saved with its factor snapshot.");
      router.refresh();
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Could not adjust this routine.");
    } finally {
      setPendingAdjustment(null);
    }
  };

  const analyzeDescription = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setIsExtracting(true);
    setAiError(null);
    setAiMessage(null);
    setAiSavedMessage(null);
    setAiProposals([]);
    setConfirmAiRoutineAddition(false);
    setAcknowledgedGoogleProcessing(false);

    try {
      const result = await extractActivitiesWithGemini({
        description: aiDescription,
        acknowledgedGoogleProcessing,
      });
      if ("error" in result) {
        setAiError(result.error);
        return;
      }

      const suggestions = result.activities.map((activity, index) => ({
        ...activity,
        draftId: `${Date.now()}-${index}`,
        selectedFactorId: activity.factorId === null ? "" : String(activity.factorId),
        quantityInputUnit:
          factors.find((factor) => factor.id === activity.factorId)?.unit ?? activity.unit ?? "",
        quantityInput:
          activity.resolutionMessage === null && activity.quantity !== null
            ? String(activity.quantity)
            : "",
      }));
      setAiProposals(suggestions);
      if (suggestions.length === 0) {
        setAiMessage("No activities were identified. Try another description or use manual entry.");
      }
    } catch (caughtError) {
      setAiError(
        caughtError instanceof Error
          ? caughtError.message
          : "Could not analyze the description. Please try again or add activities manually.",
      );
    } finally {
      setIsExtracting(false);
    }
  };

  const updateAiProposal = (draftId: string, updates: Partial<AiProposal>) => {
    setAiProposals((current) =>
      current.map((proposal) =>
        proposal.draftId === draftId ? { ...proposal, ...updates } : proposal,
      ),
    );
    setAiError(null);
    setAiMessage(null);
  };

  const confirmAiActivities = async () => {
    if (!aiProposalsReady || (aiIncludesScheduledRoutine && !confirmAiRoutineAddition)) return;

    setIsConfirmingAi(true);
    setAiError(null);
    setAiMessage(null);
    let savedCount = 0;
    try {
      for (const proposal of aiProposals) {
        const factor = factors.find((item) => item.id === Number(proposal.selectedFactorId));
        if (!factor) {
          setAiError("Choose a supported activity type for every suggestion before confirming.");
          return;
        }
        if (factor.category === "energy") {
          setAiError("Home Energy is tracked by period. Remove this suggestion and use the Home Energy page instead.");
          return;
        }

        const quantityInFactorUnit = factor.unit === "kg"
          ? convertMassQuantity(Number(proposal.quantityInput), proposal.quantityInputUnit, factor.unit)
          : proposal.quantityInputUnit === factor.unit
            ? Number(proposal.quantityInput)
            : null;
        if (quantityInFactorUnit === null) {
          setAiError(`Enter a quantity in ${factor.unit} for ${factor.name}.`);
          return;
        }

        const result = await saveActivity({
          category: factor.category,
          emissionFactorId: factor.id,
          amount: quantityInFactorUnit,
          logDate: date,
        });
        if (result.error) {
          setAiProposals((current) => current.slice(savedCount));
          setAiError(
            savedCount > 0
              ? `${result.error} ${savedCount} activity ${savedCount === 1 ? "was" : "were"} saved; the remaining suggestions are still available to review.`
              : result.error,
          );
          if (savedCount > 0) router.refresh();
          return;
        }
        savedCount += 1;
      }

      setAiProposals([]);
      setConfirmAiRoutineAddition(false);
      setAiMessage(null);
      setAiDescription("");
      setAcknowledgedGoogleProcessing(false);
      setIsAiOpen(false);
      setAiSavedMessage(`${savedCount} ${savedCount === 1 ? "activity was" : "activities were"} saved using the selected emission factors.`);
      router.refresh();
    } catch (caughtError) {
      if (savedCount > 0) {
        setAiProposals((current) => current.slice(savedCount));
        router.refresh();
      }
      setAiError(
        caughtError instanceof Error
          ? `${caughtError.message}${savedCount > 0 ? ` ${savedCount} activity ${savedCount === 1 ? "was" : "were"} saved; review the remaining suggestions before retrying.` : ""}`
          : "Could not save the confirmed activities. Please try again.",
      );
    } finally {
      setIsConfirmingAi(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-6 py-8 lg:py-12">
      <header className="max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Activity tracker
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
          Your activities
        </h1>
        <p className="mt-3 text-base leading-7 text-zinc-600">
          Record daily activities here. Home Energy is tracked separately by week or month, so you do not need to enter it every day.
        </p>
        <Link
          href="/dashboard/energy"
          className="mt-4 inline-flex rounded-lg border border-emerald-700 px-4 py-2.5 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
        >
          Update Home Energy
        </Link>
      </header>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/check-in?date=${shiftDate(date, -1)}`}
            aria-label="Previous day"
            className="grid size-10 place-items-center rounded-lg border border-zinc-200 text-lg text-zinc-700 hover:bg-zinc-50"
          >
            ‹
          </Link>
          <div className="min-w-52">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Selected date</p>
            <p className="mt-0.5 font-semibold text-zinc-900">{dateLabel(date)}</p>
          </div>
          <Link
            href={`/dashboard/check-in?date=${shiftDate(date, 1)}`}
            aria-disabled={date >= today}
            tabIndex={date >= today ? -1 : undefined}
            aria-label="Next day"
            className={`grid size-10 place-items-center rounded-lg border border-zinc-200 text-lg ${date >= today ? "pointer-events-none border-zinc-100 text-zinc-300" : "text-zinc-700 hover:bg-zinc-50"}`}
          >
            ›
          </Link>
        </div>
        <form action="/dashboard/check-in" method="get" className="flex items-center gap-3">
          <label htmlFor="activity-date" className="text-sm font-medium text-zinc-700">Choose date</label>
          <input
            id="activity-date"
            name="date"
            type="date"
            value={date}
            max={today}
            onChange={(event) => event.currentTarget.form?.requestSubmit()}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm text-zinc-900"
          />
        </form>
      </div>

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1.2fr_0.8fr]">
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-zinc-100 pb-4">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">Recorded activities</h2>
              <p className="mt-1 text-sm text-zinc-500">Manual entries add to scheduled routine estimates. Adjust a routine below rather than adding the same activity twice.</p>
            </div>
            <p className="text-sm font-semibold tabular-nums text-zinc-800">
              {hasMissingRoutineFactor ? "Partial · " : ""}{dailyTotal.toFixed(2)} kg CO₂e
            </p>
          </div>
          {activities.length === 0 && !homeEnergy ? (
            <div className="py-12 text-center">
              <p className="font-medium text-zinc-800">Nothing recorded for this day yet</p>
              <p className="mt-2 text-sm text-zinc-500">Add an activity to begin tracking. No sample activity data is shown.</p>
            </div>
          ) : (
            <ul className="divide-y divide-zinc-100">
              {homeEnergy && (
                <li className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-900">Home Energy estimate</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      Home Energy · Distributed from {homeEnergy.periodStart}–{homeEnergy.periodEnd}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      Shared among {homeEnergy.householdMembers} household {homeEnergy.householdMembers === 1 ? "member" : "members"} · recurring estimate
                    </p>
                  </div>
                  <p className="font-semibold tabular-nums text-zinc-800">
                    {homeEnergy.emissionsKgCo2e.toFixed(2)} kg CO₂e
                  </p>
                </li>
              )}
              {activities.map((activity) => (
                <li key={activity.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <div className="min-w-0">
                    <p className="font-medium text-zinc-900">{activity.label}</p>
                    <p className="mt-1 text-sm text-zinc-500">
                      {categoryLabel[activity.category] ?? activity.category} · {activity.amount} {activity.unit}
                      {" · "}{activity.entry_mode === "manual" ? "Manual" : "Routine estimate"}
                    </p>
                    <p className="mt-1 text-xs text-zinc-400">
                      {activity.amount} {activity.unit} × {activity.factor_kg_co2e} kg CO₂e/{activity.unit}
                    </p>
                    {activity.input_details?.factor && (
                      <p className="mt-1 text-xs text-zinc-400">
                        Source: {activity.input_details.factor.source || "Not recorded"} · Scope: {activity.input_details.factor.geographical_scope || "Not specified"}
                        {activity.input_details.factor.reference_year ? ` · ${activity.input_details.factor.reference_year}` : ""}
                      </p>
                    )}
                    {activity.input_details?.factor?.calculation_boundary && (
                      <p className="mt-1 text-xs text-zinc-400">
                        Boundary: {activity.input_details.factor.calculation_boundary}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <p className="font-semibold tabular-nums text-zinc-800">{activity.emissions_kg_co2e.toFixed(2)} kg</p>
                    <button
                      type="button"
                      onClick={() => startEditing(activity)}
                      className="rounded-md px-2 py-1 text-sm font-medium text-emerald-800 hover:bg-emerald-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={pendingDelete === activity.id}
                      onClick={() => removeActivity(activity.id)}
                      className="rounded-md px-2 py-1 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                    >
                      {pendingDelete === activity.id ? "Deleting…" : "Delete"}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {habits.length > 0 && (
            <section className="mt-6 border-t border-zinc-100 pt-5">
              <h3 className="font-semibold text-zinc-900">Recurring estimates</h3>
              <p className="mt-1 text-sm leading-6 text-zinc-500">
                Less is half the configured quantity, More is 1.5 times, and None is zero. These adjustment presets are explicit approximations.
              </p>
              <ul className="mt-3 divide-y divide-zinc-100">
                {habits.map((habit) => {
                  const amount = habit.adjustment?.amount ?? habit.amount;
                  const emissions = habit.adjustment?.emissionsKgCo2e ??
                    (habit.factorKgCo2e === null ? null : habit.amount * habit.factorKgCo2e);
                  return (
                    <li key={habit.id} className="py-4">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <div>
                          <p className="font-medium text-zinc-900">{habit.label}</p>
                          <p className="mt-1 text-sm text-zinc-500">
                            {categoryLabel[habit.category] ?? habit.category} · {amount} {habit.unit ?? "unit"}
                            {habit.adjustment ? ` · ${habit.adjustment.level === "quick_same" ? "normal" : habit.adjustment.level.replace("quick_", "")}` : " · Normal estimate"}
                          </p>
                        </div>
                        <p className="text-sm font-semibold tabular-nums text-zinc-800">
                          {emissions === null ? "Estimate unavailable" : `${emissions.toFixed(2)} kg CO₂e`}
                        </p>
                      </div>
                      {habit.factorKgCo2e === null ? (
                        <p className="mt-2 text-sm text-amber-800">This routine has no saved emission-factor snapshot. Edit it to select a supported factor before including it in totals.</p>
                      ) : (
                        <div className="mt-3 flex flex-wrap gap-2">
                          {(["less", "normal", "more", "none"] as const).map((level) => (
                            <button
                              key={level}
                              type="button"
                              disabled={pendingAdjustment === habit.id}
                              aria-pressed={habit.adjustment?.level === `quick_${level === "normal" ? "same" : level}`}
                              onClick={() => adjustHabit(habit.id, level)}
                              className={`rounded-md border px-3 py-1.5 text-xs font-medium capitalize disabled:opacity-50 ${
                                habit.adjustment?.level === `quick_${level === "normal" ? "same" : level}`
                                  ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                                  : "border-zinc-200 text-zinc-600 hover:bg-zinc-50"
                              }`}
                            >
                              {pendingAdjustment === habit.id ? "Saving…" : level}
                            </button>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}
        </section>

        <section className="rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold text-zinc-900">Describe activities with AI</h2>
                <p className="mt-1 text-sm text-zinc-600">
                  Optional: turn a description into editable activity suggestions.
                </p>
              </div>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-controls="ai-activity-dialog"
                onClick={() => {
                  setAiSavedMessage(null);
                  setIsAiOpen(true);
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <Sparkles size={16} aria-hidden="true" />
                Describe activities
              </button>
            </div>
          </div>
          {aiSavedMessage && (
            <p role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
              {aiSavedMessage}
            </p>
          )}

          <dialog
            ref={aiDialogRef}
            id="ai-activity-dialog"
            aria-labelledby="ai-activity-title"
            aria-describedby="ai-activity-description-help"
            onClose={() => setIsAiOpen(false)}
            onCancel={(event) => {
              if (isConfirmingAi) event.preventDefault();
            }}
            onClick={(event) => {
              if (event.target === event.currentTarget && !isConfirmingAi) {
                setIsAiOpen(false);
              }
            }}
            className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-3xl border-0 bg-white p-0 text-zinc-900 shadow-2xl backdrop:bg-zinc-950/60 backdrop:backdrop-blur-sm"
          >
            <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-7">
              <div className="mb-5 flex items-start justify-between gap-4 border-b border-zinc-100 pb-5">
                <div>
                  <h2 id="ai-activity-title" className="text-xl font-semibold tracking-tight text-zinc-900">
                    Describe activities with AI
                  </h2>
                  <p id="ai-activity-description-help" className="mt-1 text-sm text-zinc-500">
                    Describe what you did, then review and confirm the suggested activities.
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Close AI activity window"
                  disabled={isConfirmingAi}
                  onClick={() => setIsAiOpen(false)}
                  className="grid size-9 shrink-0 place-items-center rounded-lg text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <X size={20} aria-hidden="true" />
                </button>
              </div>

              <div className="space-y-4">
                <form onSubmit={analyzeDescription} className="space-y-3">
                  <label htmlFor="ai-activity-description" className="block text-sm font-medium text-zinc-700">
                    Describe what you did
                    <textarea
                      id="ai-activity-description"
                      value={aiDescription}
                      maxLength={2000}
                      onChange={(event) => setAiDescription(event.target.value)}
                      rows={4}
                      placeholder="For example: I took the bus for 8 km, ate one portion of beef, or had a veggie pizza."
                      className={inputClassName}
                      required
                    />
                  </label>
                  <label className="flex items-start gap-2 text-sm leading-5 text-zinc-700">
                    <input
                      type="checkbox"
                      checked={acknowledgedGoogleProcessing}
                      onChange={(event) => setAcknowledgedGoogleProcessing(event.target.checked)}
                      className="mt-1"
                    />
                    <span>
                      I understand this description will be sent to <span className="font-bold">Google Gemini</span> for activity extraction. The tracker does not save it; Google&apos;s data-handling terms apply.
                    </span>
                  </label>
                  <button
                    type="submit"
                    disabled={isExtracting || isConfirmingAi || !acknowledgedGoogleProcessing || !aiDescription.trim()}
                    className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {isExtracting ? "Analyzing…" : "Analyze description"}
                  </button>
                </form>

                {aiError && <p role="alert" className="text-sm text-red-700">{aiError}</p>}
                {aiMessage && <p role="status" className="text-sm text-emerald-800">{aiMessage}</p>}
                {aiIncludesHomeEnergy && (
                  <p role="status" className="text-sm text-amber-800">
                    Home Energy uses a weekly or monthly estimate. Remove that suggestion to save the other daily activities.
                  </p>
                )}

                {aiProposals.length > 0 && (
                  <div className="space-y-4 border-t border-emerald-200 pt-4">
                    <div>
                      <h3 className="font-semibold text-zinc-900">Review suggestions</h3>
                      <p className="mt-1 text-xs leading-5 text-zinc-600">
                        AI may infer food components and serving sizes. Check every suggestion and edit or remove anything that does not match. The AI does not choose factor values or calculate emissions.
                      </p>
                    </div>
                    <ul className="space-y-3">
                      {aiProposals.map((proposal) => {
                        const proposalFactors = factors.filter((factor) => factor.category === proposal.category);
                        const selectedProposalFactor = factors.find(
                          (factor) => factor.id === Number(proposal.selectedFactorId),
                        );
                        const isReady = isReviewActivityReady(proposal, factors);

                        return (
                          <li key={proposal.draftId} className="rounded-lg border border-zinc-200 bg-white p-3">
                            <div className="flex items-start justify-between gap-3">
                              <p className="text-sm font-semibold text-zinc-900">
                                {proposal.activityType ?? "Unclassified activity"}
                              </p>
                              <button
                                type="button"
                                disabled={isConfirmingAi}
                                onClick={() => {
                                  setAiProposals((current) =>
                                    current.filter((item) => item.draftId !== proposal.draftId),
                                  );
                                  setAiError(null);
                                }}
                                aria-label={`Remove ${proposal.activityType ?? "unclassified activity"}`}
                                className="shrink-0 rounded px-2 py-1 text-xs font-medium text-red-700 hover:bg-red-50"
                              >
                                Remove
                              </button>
                            </div>
                            {proposal.additionalDetails && (
                              <p className="mt-1 text-xs leading-5 text-zinc-500">{proposal.additionalDetails}</p>
                            )}
                            {proposal.ingredientInferred && (
                              <p className="mt-2 text-xs font-medium text-amber-800">
                                AI-inferred food component — verify or remove it.
                              </p>
                            )}
                            {proposal.quantityEstimated && proposal.quantity !== null && (
                              <p className="mt-2 text-xs font-medium text-amber-800">
                                AI-estimated serving quantity — check or edit it before saving.
                              </p>
                            )}
                            {proposal.clarificationQuestion && (
                              <p className="mt-2 text-xs font-medium text-amber-800">{proposal.clarificationQuestion}</p>
                            )}
                            <div className="mt-3 grid gap-3 sm:grid-cols-2">
                              <label className="block text-xs font-medium text-zinc-700">
                                Category
                                <select
                                  value={proposal.category ?? ""}
                                  disabled={isConfirmingAi}
                                  onChange={(event) => {
                                    const nextCategory = categoryOrder.find(
                                      (category) => category === event.target.value,
                                    );
                                    if (!nextCategory) return;
                                    updateAiProposal(proposal.draftId, {
                                      category: nextCategory,
                                      selectedFactorId: "",
                                      quantityInput: "",
                                      quantityInputUnit: "",
                                      unitConversion: null,
                                      factorMappingMessage: null,
                                    });
                                  }}
                                  className={inputClassName}
                                >
                                  <option value="">Choose category</option>
                                  {proposal.category === "energy" && (
                                    <option value="energy" disabled>Home Energy (tracked by period)</option>
                                  )}
                                  {availableCategories.map((category) => (
                                    <option key={category} value={category}>
                                      {categoryLabel[category] ?? category}
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="block text-xs font-medium text-zinc-700">
                                Supported activity type
                                <select
                                  value={proposal.selectedFactorId}
                                  onChange={(event) => {
                                    const nextFactor = factors.find(
                                      (factor) => factor.id === Number(event.target.value),
                                    );
                                    updateAiProposal(proposal.draftId, {
                                      selectedFactorId: event.target.value,
                                      quantityInput: "",
                                      quantityInputUnit: nextFactor?.unit ?? "",
                                      unitConversion: null,
                                      factorMappingMessage: null,
                                    });
                                  }}
                                  className={inputClassName}
                                  disabled={!proposal.category || isConfirmingAi}
                                >
                                  <option value="">Choose a factor</option>
                                  {proposalFactors.map((factor) => (
                                    <option key={factor.id} value={factor.id}>
                                      {factor.name} (per {factor.unit})
                                    </option>
                                  ))}
                                </select>
                              </label>
                              <label className="block text-xs font-medium text-zinc-700 sm:col-span-2">
                                Quantity{selectedProposalFactor ? ` (${proposal.quantityInputUnit || selectedProposalFactor.unit})` : ""}
                                <div className="flex items-center gap-2">
                                  <input
                                    type="number"
                                    min="0"
                                    max="99999999.9999"
                                    step="any"
                                    inputMode="decimal"
                                    value={proposal.quantityInput}
                                    onChange={(event) =>
                                      updateAiProposal(proposal.draftId, {
                                        quantityInput: event.target.value,
                                        unitConversion: null,
                                      })
                                    }
                                    className={inputClassName}
                                    disabled={!selectedProposalFactor || isConfirmingAi}
                                  />
                                  {selectedProposalFactor?.unit === "kg" && (
                                    <select
                                      aria-label={`Quantity unit for ${proposal.activityType ?? "activity"}`}
                                      value={proposal.quantityInputUnit}
                                      disabled={isConfirmingAi}
                                      onChange={(event) => {
                                        const converted = proposal.quantityInput.trim()
                                          ? convertMassQuantity(
                                              Number(proposal.quantityInput),
                                              proposal.quantityInputUnit,
                                              event.target.value,
                                            )
                                          : null;
                                        updateAiProposal(proposal.draftId, {
                                          quantityInputUnit: event.target.value,
                                          ...(converted === null ? {} : { quantityInput: String(converted) }),
                                          unitConversion: null,
                                        });
                                      }}
                                      className={inputClassName}
                                    >
                                      <option value="g">g</option>
                                      <option value="kg">kg</option>
                                    </select>
                                  )}
                                </div>
                              </label>
                            </div>
                            {proposal.factorMappingMessage && (
                              <p className="mt-2 text-xs leading-5 text-amber-800">{proposal.factorMappingMessage}</p>
                            )}
                            {proposal.unitConversion && (
                              <p className="mt-2 text-xs leading-5 text-emerald-800">
                                Converted {proposal.unitConversion.originalQuantity} {proposal.unitConversion.originalUnit} to {proposal.unitConversion.convertedQuantity} {proposal.unitConversion.convertedUnit}.
                              </p>
                            )}
                            {!isReady && (
                              <p className="mt-2 text-xs leading-5 text-amber-800">
                                {proposal.resolutionMessage ?? "Select a supported factor and enter a quantity in its displayed unit."}
                                {proposal.quantity !== null && proposal.unit
                                  ? ` AI detected ${proposal.quantity} ${proposal.unit}; that value was not copied because the units may differ.`
                                  : ""}
                              </p>
                            )}
                            {isReady && (
                              <p className="mt-2 text-xs text-zinc-500">
                                Emissions will be calculated after confirmation using the selected factor.
                              </p>
                            )}
                          </li>
                        );
                      })}
                    </ul>

                    {aiIncludesScheduledRoutine && (
                      <label className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                        <input
                          type="checkbox"
                          checked={confirmAiRoutineAddition}
                          onChange={(event) => setConfirmAiRoutineAddition(event.target.checked)}
                          className="mt-1"
                        />
                        <span>
                          I understand matching manual entries are separate from my scheduled routine estimates and will be added to them.
                        </span>
                      </label>
                    )}
                    <button
                      type="button"
                      onClick={confirmAiActivities}
                      disabled={
                        isConfirmingAi ||
                        !aiProposalsReady ||
                        (aiIncludesScheduledRoutine && !confirmAiRoutineAddition)
                      }
                      className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {isConfirmingAi ? "Saving confirmed activities…" : `Confirm and save ${aiProposals.length} ${aiProposals.length === 1 ? "activity" : "activities"}`}
                    </button>
                    {!aiProposalsReady && (
                      <p className="text-xs text-zinc-500">
                        Resolve or remove every suggestion before confirming.
                      </p>
                    )}
                  </div>
                )}
              </div>
            </div>
          </dialog>
          <h2 className="text-xl font-semibold text-zinc-900">
            {editing ? "Edit activity" : "Add activity"}
          </h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">
            Select a documented factor and enter its quantity. Units depend on the activity type.
          </p>
          <form onSubmit={submitActivity} className="mt-5 space-y-4">
            <label className="block text-sm font-medium text-zinc-700">
              Category
              <select
                value={selectedCategory}
                onChange={(event) => {
                  const category = categoryOrder.find((value) => value === event.target.value);
                  if (!category) return;
                  setSelectedCategory(category);
                  setFactorId("");
                  setAmount("");
                  setAmountUnit("g");
                  setConfirmAdditionalEntry(false);
                }}
                className={inputClassName}
                required
              >
                {selectedCategory === "energy" && editing && (
                  <option value="energy">Home Energy (previous daily entry)</option>
                )}
                {availableCategories.map((category) => (
                  <option key={category} value={category}>{categoryLabel[category] ?? category}</option>
                ))}
              </select>
            </label>
            <label className="block text-sm font-medium text-zinc-700">
              Activity type
              <select
                value={factorId}
                onChange={(event) => {
                  const nextFactor = factors.find((factor) => factor.id === Number(event.target.value));
                  setAmount("");
                  setFactorId(event.target.value);
                  setAmountUnit(nextFactor?.unit === "kg" ? "g" : nextFactor?.unit ?? "g");
                  setConfirmAdditionalEntry(false);
                }}
                className={inputClassName}
                required
              >
                <option value="">Choose a type</option>
                {categoryFactors.map((factor) => (
                  <option key={factor.id} value={factor.id}>{factor.name} (per {factor.unit})</option>
                ))}
              </select>
            </label>
            {matchesScheduledHabit && (
              <label className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                <input
                  type="checkbox"
                  checked={confirmAdditionalEntry}
                  onChange={(event) => setConfirmAdditionalEntry(event.target.checked)}
                  className="mt-1"
                />
                <span>
                  This is separate from my scheduled {selectedFactor?.name} routine. Manual entries add to the routine estimate; use the Less/Normal/More/None controls above to adjust the routine itself.
                </span>
              </label>
            )}
            {selectedFactor && (
              <div className="rounded-lg bg-zinc-50 p-3 text-xs leading-5 text-zinc-600">
                {selectedFactor.description && <p>{selectedFactor.description}</p>}
                <p className={selectedFactor.description ? "mt-1" : ""}>
                  Factor source: {selectedFactor.source?.trim() || "Not recorded"}.
                </p>
                <p>
                  Scope: {selectedFactor.geographicalScope?.trim() || "Not specified"}
                  {" · Reference year: "}{selectedFactor.referenceYear ?? "Not specified"}
                </p>
                {selectedFactor.calculationBoundary && (
                  <p>Calculation boundary: {selectedFactor.calculationBoundary}</p>
                )}
              </div>
            )}
            <label className="block text-sm font-medium text-zinc-700">
              Quantity{selectedFactor ? ` (${selectedFactor.unit === "kg" ? amountUnit : selectedFactor.unit})` : ""}
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                  className={inputClassName}
                  required
                />
                {selectedFactor?.unit === "kg" && (
                  <select
                    aria-label={`Quantity unit for ${selectedFactor.name}`}
                    value={amountUnit}
                    disabled={isSaving}
                    onChange={(event) => {
                      const nextUnit = event.target.value;
                      const converted = amount.trim()
                        ? convertMassQuantity(Number(amount), amountUnit, nextUnit)
                        : null;
                      setAmountUnit(nextUnit);
                      if (converted !== null) setAmount(String(converted));
                    }}
                    className={inputClassName}
                  >
                    <option value="g">Grams (g)</option>
                    <option value="kg">Kilograms (kg)</option>
                  </select>
                )}
              </div>
            </label>
            {(error || message) && (
              <p role={error ? "alert" : "status"} className={`text-sm ${error ? "text-red-700" : "text-emerald-800"}`}>
                {error ?? message}
              </p>
            )}
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={isSaving || factors.length === 0 || availableCategories.length === 0 || (matchesScheduledHabit && !confirmAdditionalEntry)}
                className="rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? "Saving…" : editing ? "Save changes" : "Add activity"}
              </button>
              {editing && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 hover:bg-zinc-50"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </section>
      </div>
      <p className="mt-6 text-xs leading-5 text-zinc-500">
        CO₂e expresses different greenhouse gases in a common unit. Estimates depend on available factors and may not include every lifecycle impact. Walking and cycling factors in this catalog are operational estimates and should not be read as proof of zero lifecycle emissions.
      </p>
      <p className="mt-2 text-sm text-zinc-500">
        Want to update your usual routine? <Link href="/dashboard/habits" className="font-semibold text-emerald-800 underline">Manage habits</Link>.
      </p>
    </div>
  );
}
