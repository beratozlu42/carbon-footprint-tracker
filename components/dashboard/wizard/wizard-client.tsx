"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { createClient as createBrowserSupabaseClient } from "@/lib/supabase/client";
import { calculateEmission } from "@/lib/carbon/calculateEmission";
import { WIZARD_STEPS } from "./constants";
import WizardQuestion from "./wizard-question";
import WizardResult from "./wizard-result";
import type { WizardAnswers, WizardCategory, WizardCategoryAnswer, WizardFactor } from "./types";

type Props = { factors: WizardFactor[]; queryError: string | null; wizardCompleted: boolean };

export default function WizardClient({ factors, queryError, wizardCompleted }: Props) {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [answers, setAnswers] = useState<WizardAnswers>({});
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [alreadyCompleted, setAlreadyCompleted] = useState(false);
  const saveInProgress = useRef(false);
  const hasSaved = useRef(false);
  const currentStep = WIZARD_STEPS[currentStepIndex];
  const isUnavailable = Boolean(queryError) || factors.length === 0;
  const currentAnswer = currentStep.id !== "intro" && currentStep.id !== "result" ? answers[currentStep.id] : undefined;
  const categoryReady = currentStep.id === "intro" || currentStep.id === "result" || Boolean(
    currentAnswer?.choiceId && currentAnswer.factorId !== null && Number.isFinite(currentAnswer.quantity) && currentAnswer.quantity >= 0,
  );

  const updateAnswer = (category: WizardCategory, answer: WizardCategoryAnswer) => {
    setAnswers((current) => ({ ...current, [category]: answer }));
  };

  const handleNext = async () => {
    const nextStepIndex = Math.min(WIZARD_STEPS.length - 1, currentStepIndex + 1);
    const isCompleting = nextStepIndex === WIZARD_STEPS.length - 1;

    if (!isCompleting || hasSaved.current) {
      setCurrentStepIndex(nextStepIndex);
      return;
    }
    if (saveInProgress.current) return;

    saveInProgress.current = true;
    setIsSaving(true);
    setSaveError(null);

    try {
      const supabase = createBrowserSupabaseClient();
      const { data: { user }, error: authError } = await supabase.auth.getUser();
      if (authError || !user) {
        setSaveError(authError?.message ?? "Please sign in again before saving your estimate.");
        return;
      }

      const { activities } = calculateEmission(answers, factors);
      const items = activities.map((activity) => {
        const step = WIZARD_STEPS.find((item) => item.id === activity.category);
        const choice = step?.choices?.find((item) => item.id === answers[activity.category]?.choiceId);

        return {
          category: activity.category,
          emission_factor_id: activity.factor.id,
          label: choice?.label ?? activity.factor.name,
          factor_name: activity.factor.name,
          factor_source: activity.factor.source,
          amount: activity.quantity,
          unit: activity.factor.unit,
          factor_kg_co2e: activity.factor.factorKgCo2e,
        };
      });

      const { data: completionRecorded, error } = await supabase.rpc(
        "complete_footprint_wizard",
        { p_items: items },
      );
      if (error) {
        setSaveError(error.message);
        return;
      }
      if (!completionRecorded) {
        setAlreadyCompleted(true);
        return;
      }

      hasSaved.current = true;
      setCurrentStepIndex(nextStepIndex);
    } catch {
      setSaveError("We could not save your estimate. Please try again.");
    } finally {
      saveInProgress.current = false;
      setIsSaving(false);
    }
  };

  if (wizardCompleted || alreadyCompleted) {
    return (
      <div className="mx-auto flex items-center justify-center max-w-4xl px-6 py-12 lg:py-20">
        <section className="max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Footprint wizard
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900">
            You already completed this calculation.
          </h1>
          <p className="mt-4 leading-7 text-zinc-600">
            Your starting footprint is already saved as an assessment. This wizard is only for your initial calculation.
          </p>
          <Link
            href="/dashboard"
            className="mt-6 inline-flex rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Go to dashboard
          </Link>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12 lg:py-20">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Footprint wizard
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
          Build your estimate step by step.
        </h1>
        <p className="mt-5 text-lg leading-8 text-zinc-600">
          Set your typical habits once. Use a short weekly check-in afterward to record how each week compares.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
        <aside className="self-start rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
          <h2 className="text-sm font-semibold text-zinc-900">Wizard steps</h2>
          <ol className="mt-4 space-y-3">
            {WIZARD_STEPS.map((step, index) => (
              <li key={step.id} className={`flex items-center gap-3 text-sm ${index === currentStepIndex ? "font-semibold text-emerald-700" : "text-zinc-500"}`}>
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${index <= currentStepIndex ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}>
                  {index + 1}
                </span>
                <span>{step.title}</span>
              </li>
            ))}
          </ol>

          <div className="mt-6 flex gap-3 border-t border-zinc-200 pt-6">
            <button type="button" onClick={() => setCurrentStepIndex((index) => Math.max(0, index - 1))} disabled={currentStepIndex === 0} className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
            {currentStep.id !== "result" && <button type="button" onClick={handleNext} disabled={!categoryReady || isSaving || (isUnavailable && currentStep.id !== "intro")} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">{isSaving ? "Saving…" : "Next"}</button>}
          </div>
          {saveError && <p role="alert" className="mt-4 text-sm text-red-700">We could not save your estimate: {saveError}</p>}
        </aside>
        {queryError && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">We could not load the shared emission factors: {queryError}</p>}
        {!queryError && factors.length === 0 && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">No shared emission factors are available yet. The wizard is unavailable until they are added.</p>}
        {currentStep.id !== "result" && <WizardQuestion step={currentStep} answers={answers} factors={factors} onAnswerChange={updateAnswer} />}
        {currentStep.id === "result" && <WizardResult answers={answers} factors={factors} />}

      </div>

      {currentStep.id === "result" && (
        <Link
          href="/dashboard/check-in"
          className="mt-8 inline-flex rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
        >
          Start today&apos;s check-in
        </Link>
      )}
    </div>
  );
}
