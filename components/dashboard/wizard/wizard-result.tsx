import { WIZARD_STEPS } from "./constants";
import { calculateEmission } from "../../../lib/carbon/calculateEmission";
import type { WizardAnswers, WizardFactor } from "./types";

type Props = {
  answers: WizardAnswers;
  factors: WizardFactor[];
};

export default function WizardResult({ answers, factors }: Props) {
  const { activities: calculatedActivities, total } = calculateEmission(answers, factors);
  const activities = calculatedActivities.map((activity) => {
    const answer = answers[activity.category];
    const choice = WIZARD_STEPS.find((step) => step.id === activity.category)?.choices?.find((item) => item.id === answer?.choiceId);
    return { ...activity, label: choice?.label ?? activity.factor.name };
  });
  const tone = total <= 100
    ? "border-emerald-200 bg-emerald-600 text-white"
    : total <= 250
      ? "border-zinc-200 bg-white text-zinc-900"
      : "border-red-200 bg-red-600 text-white";

  return (
    <section className={`rounded-2xl border p-6 shadow-sm sm:p-8 ${tone}`}>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-200">
        Estimated result
      </p>
      <h2 className="mt-3 text-2xl font-semibold text-zinc-200">Your estimate</h2>
      <p className="mt-5 text-5xl font-bold tracking-tight">{total.toFixed(1)} <span className="text-base font-medium">kg CO₂e/week</span></p>
      <div className="mt-8 border-t border-current/20 pt-6">
        <h3 className="text-sm font-semibold">Selected activities</h3>
        <ul className="mt-3 space-y-3 text-sm">
          {activities.map(({ category, label, factor, quantity, emissions }) => (
            <li key={category} className="flex flex-wrap justify-between gap-2">
              <span>{label} <span className="text-xs opacity-75">({factor.name}, {quantity} {factor.unit}/week)</span></span>
              <span>{emissions.toFixed(1)} kg CO₂e</span>
              <span className="basis-full text-xs opacity-75">Source: {factor.source ?? "Not specified"}</span>
            </li>
          ))}
        </ul>
      </div>
      <p className="mt-6 text-sm opacity-80">
        Next, choose how often you want to check in and what support would be useful.
      </p>
      <p className="mt-3 text-xs leading-5 opacity-75">
        This is an estimate based on the displayed factors and assumptions, not a direct measurement. Walking and cycling factors represent direct tailpipe emissions only and do not imply zero lifecycle emissions.
      </p>
    </section>
  );
}
