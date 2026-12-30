"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { calculateEmission } from "@/lib/carbon/calculateEmission";
import { saveWizardAssessment, saveWizardPreferences } from "@/services/dashboard/wizard-actions";
import { WIZARD_STEPS } from "./constants";
import WizardQuestion from "./wizard-question";
import WizardPreferencesQuestion from "./wizard-preferences-question";
import WizardResult from "./wizard-result";
import type { UserPreferences, WizardPreferenceAnswers } from "@/lib/user-preferences";
import type {
  WizardAnswers,
  WizardCategory,
  WizardCategoryAnswer,
  WizardFactor,
  WizardPreferenceStepId,
  WizardStepId,
} from "./types";

type Props = {
  factors: WizardFactor[];
  queryError: string | null;
  wizardCompleted: boolean;
  preferencesCompleted: boolean;
  initialPreferences: UserPreferences;
};

const preferenceStartIndex = WIZARD_STEPS.findIndex((step) => step.id === "cadence");
const preferenceStepIds: WizardPreferenceStepId[] = ["cadence", "goal", "time", "focus", "recommendations"];

function isWizardCategory(stepId: WizardStepId): stepId is WizardCategory {
  return ["transport", "energy", "food", "travel", "shopping"].includes(stepId);
}

function isPreferenceStep(stepId: WizardStepId): stepId is WizardPreferenceStepId {
  return preferenceStepIds.includes(stepId as WizardPreferenceStepId);
}

export default function WizardClient({
  factors,
  queryError,
  wizardCompleted,
  preferencesCompleted,
  initialPreferences,
}: Props) {
  const router = useRouter();
  const [currentStepIndex, setCurrentStepIndex] = useState(wizardCompleted ? preferenceStartIndex : 0);
  const [answers, setAnswers] = useState<WizardAnswers>({});
  const [assessmentSaved, setAssessmentSaved] = useState(wizardCompleted);
  const [savedPreferences, setSavedPreferences] = useState(wizardCompleted && preferencesCompleted);
  const [preferenceAnswers, setPreferenceAnswers] = useState<WizardPreferenceAnswers>({
    checkInFrequency: preferencesCompleted ? initialPreferences.checkInFrequency : null,
    mainGoal: initialPreferences.mainGoal,
    timeCommitment: initialPreferences.timeCommitment,
    focusCategories: initialPreferences.focusCategories,
    recommendationStyle: initialPreferences.recommendationStyle,
  });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const saveInProgress = useRef(false);
  const hasSaved = useRef(wizardCompleted);
  const currentStep = WIZARD_STEPS[currentStepIndex];
  const stepListStartIndex =
    assessmentSaved && currentStep.id !== "result" ? preferenceStartIndex : 0;
  const isUnavailable = Boolean(queryError) || factors.length === 0;
  const currentAnswer = isWizardCategory(currentStep.id) ? answers[currentStep.id] : undefined;
  const categoryReady = currentStep.id === "intro" ||
    currentStep.id === "result" ||
    currentStep.id !== "cadence" && !isWizardCategory(currentStep.id) ||
    Boolean(currentAnswer?.choiceId && currentAnswer.factorId !== null && Number.isFinite(currentAnswer.quantity) && currentAnswer.quantity >= 0) ||
    (currentStep.id === "cadence" && preferenceAnswers.checkInFrequency !== null);

  const updateAnswer = (category: WizardCategory, answer: WizardCategoryAnswer) => {
    setAnswers((current) => ({ ...current, [category]: answer }));
  };

  const handleNext = async () => {
    const nextStepIndex = Math.min(WIZARD_STEPS.length - 1, currentStepIndex + 1);
    const isCompleting = currentStep.id === "shopping" && WIZARD_STEPS[nextStepIndex].id === "result";

    if (currentStep.id === "recommendations") {
      if (!preferenceAnswers.checkInFrequency || saveInProgress.current) return;

      saveInProgress.current = true;
      setIsSaving(true);
      setSaveError(null);
      try {
        const preferences: UserPreferences = {
          ...preferenceAnswers,
          checkInFrequency: preferenceAnswers.checkInFrequency,
        };
        await saveWizardPreferences(preferences);
        setSavedPreferences(true);
        router.refresh();
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "We could not save your preferences. Please try again.");
      } finally {
        saveInProgress.current = false;
        setIsSaving(false);
      }
      return;
    }

    if (!isCompleting || hasSaved.current) {
      setCurrentStepIndex(nextStepIndex);
      return;
    }
    if (saveInProgress.current) return;

    saveInProgress.current = true;
    setIsSaving(true);
    setSaveError(null);

    try {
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

      const completionRecorded = await saveWizardAssessment(items);
      if (!completionRecorded) {
        hasSaved.current = true;
        setAssessmentSaved(true);
        setCurrentStepIndex(nextStepIndex);
        return;
      }

      hasSaved.current = true;
      setAssessmentSaved(true);
      setCurrentStepIndex(nextStepIndex);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : "We could not save your estimate. Please try again.");
    } finally {
      saveInProgress.current = false;
      setIsSaving(false);
    }
  };

  if (assessmentSaved && savedPreferences) {
    return (
      <div className="mx-auto flex items-center justify-center max-w-4xl px-6 py-12 lg:py-20">
        <section className="max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 shadow-sm">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Footprint wizard
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900">
            Your setup is complete.
          </h1>
          <p className="mt-4 leading-7 text-zinc-600">
            Your starting footprint and preferences are saved. You can change your preferences from your profile.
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
          {assessmentSaved ? "Personalize your check-ins." : "Build your estimate step by step."}
        </h1>
        <p className="mt-5 text-lg leading-8 text-zinc-600">
          Set your typical habits once, then choose how often you want to check in and what support works for you. Don&apos;t worry, it won&apos;t take long and you can always change your preferences later.
        </p>
      </div>

      <div className="mt-10 grid gap-8 lg:grid-cols-[0.7fr_1.3fr]">
        <aside className="self-start rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm sm:p-6">
          <div className="hidden sm:block">
            <h2 className="text-sm font-semibold text-zinc-900">Wizard steps</h2>
            <ol className="mt-4 space-y-3">
              {WIZARD_STEPS.slice(stepListStartIndex).map((step, shownIndex) => {
                const index = shownIndex + stepListStartIndex;
                return (
                  <li key={step.id} className={`flex items-center gap-3 text-sm ${index === currentStepIndex ? "font-semibold text-emerald-700" : "text-zinc-500"}`}>
                    <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${index <= currentStepIndex ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-600"}`}>
                      {shownIndex + 1}
                    </span>
                    <span>{step.title}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          <div className="flex gap-3 sm:mt-6 sm:border-t sm:border-zinc-200 sm:pt-6">
            <button type="button" onClick={() => setCurrentStepIndex((index) => Math.max(stepListStartIndex, index - 1))} disabled={currentStepIndex === stepListStartIndex || (assessmentSaved && currentStep.id === "result")} className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 disabled:cursor-not-allowed disabled:opacity-40">Previous</button>
            <button type="button" onClick={handleNext} disabled={!categoryReady || isSaving || (isUnavailable && isWizardCategory(currentStep.id))} className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-40">
              {isSaving ? "Saving…" : currentStep.id === "recommendations" ? "Finish setup" : currentStep.id === "result" ? "Continue" : "Next"}
            </button>
          </div>
          {saveError && <p role="alert" className="mt-4 text-sm text-red-700">We could not save {currentStep.id === "recommendations" ? "your preferences" : "your estimate"}: {saveError}</p>}
        </aside>
        {queryError && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">We could not load the shared emission factors: {queryError}</p>}
        {!queryError && factors.length === 0 && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">No shared emission factors are available yet. The wizard is unavailable until they are added.</p>}
        {currentStep.id !== "result" && !isPreferenceStep(currentStep.id) && <WizardQuestion step={currentStep} answers={answers} factors={factors} onAnswerChange={updateAnswer} />}
        {currentStep.id === "result" && <WizardResult answers={answers} factors={factors} />}
        {isPreferenceStep(currentStep.id) && (
          <WizardPreferencesQuestion
            step={currentStep.id}
            preferences={preferenceAnswers}
            onPreferencesChange={setPreferenceAnswers}
          />
        )}
      </div>
    </div>
  );
}
