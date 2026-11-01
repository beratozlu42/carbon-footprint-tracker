import type { WizardStepDefinition } from "./constants";
import type {
  WizardAnswers,
  WizardCategory,
  WizardCategoryAnswer,
  WizardFactor,
} from "./types";

type Props = {
  step: WizardStepDefinition;
  answers: WizardAnswers;
  factors: WizardFactor[];
  onAnswerChange: (category: WizardCategory, answer: WizardCategoryAnswer) => void;
};

export default function WizardQuestion({ step, answers, factors, onAnswerChange }: Props) {
  if (step.id === "intro") {
    return (
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">{step.id}</p>
        <h2 className="mt-3 text-2xl font-semibold text-zinc-900">{step.title}</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600">{step.description}</p>
        <p className="mt-8 rounded-xl bg-emerald-50 p-5 text-sm leading-6 text-emerald-900">
          Choose the option that best matches your usual habits in each category. The app will estimate the rest, and you can review or change your answers before seeing the result.
        </p>
      </section>
    );
  }

  if (
    step.id === "result" ||
    ["cadence", "goal", "time", "focus", "recommendations"].includes(step.id)
  ) return null;

  const category = step.id as WizardCategory;
  const answer = answers[category] ?? { choiceId: null, factorId: null, quantity: 0 };
  const choices = step.choices ?? [];

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
        {step.id}
      </p>
      <h2 className="mt-3 text-2xl font-semibold text-zinc-900">{step.title}</h2>
      <p className="mt-2 text-sm leading-6 text-zinc-600">{step.description}</p>
      <div className="mt-8 space-y-3" role="radiogroup" aria-label={`${step.title} choices`}>
        {choices.map((choice) => {
          const factor = choice.isCustom
            ? undefined
            : factors.find((item) => item.name === choice.factorName && item.category === category);
          const isSelected = answer.choiceId === choice.id;

          return (
            <button
              key={choice.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={!choice.isCustom && !factor}
              onClick={() => {
                if (choice.isCustom) {
                  onAnswerChange(category, { choiceId: choice.id, factorId: answer.factorId, quantity: answer.quantity });
                } else if (factor) {
                  onAnswerChange(category, { choiceId: choice.id, factorId: factor.id, quantity: choice.estimatedQuantity });
                }
              }}
              className={`w-full rounded-xl border p-4 text-left transition focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                isSelected ? "border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600" : "border-zinc-200 bg-white hover:border-emerald-400"
              } disabled:cursor-not-allowed disabled:opacity-50`}
            >
              <span className="flex items-start justify-between gap-4">
                <span>
                  <span className="block font-semibold text-zinc-900">{choice.label}</span>
                  <span className="mt-1 block text-sm leading-6 text-zinc-600">{choice.description}</span>
                </span>
                <span className="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full border border-zinc-400" aria-hidden="true">
                  {isSelected && <span className="h-2.5 w-2.5 rounded-full bg-emerald-600" />}
                </span>
              </span>
              {!choice.isCustom && !factor && <span className="mt-3 block text-xs font-medium text-red-700">This option is currently unavailable.</span>}
            </button>
          );
        })}
        {choices.length === 0 && <p className="text-sm text-red-700">No choices are available for this category.</p>}
      </div>
      {answer.choiceId === "custom" && (
        <div className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-zinc-800">
            Emission factor
            <select
              value={answer.factorId ?? ""}
              onChange={(event) => onAnswerChange(category, {
                ...answer,
                choiceId: "custom",
                factorId: event.target.value ? Number(event.target.value) : null,
              })}
              className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-normal text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
            >
              <option value="">Choose a factor</option>
              {factors.filter((factor) => factor.category === category).map((factor) => (
                <option key={factor.id} value={factor.id}>{factor.name} ({factor.factorKgCo2e} kg CO₂e/{factor.unit})</option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-zinc-800">
            Amount per week
            <input
              type="number"
              min="0"
              step="any"
              value={Number.isFinite(answer.quantity) ? answer.quantity : ""}
              onChange={(event) => onAnswerChange(category, {
                ...answer,
                choiceId: "custom",
                quantity: event.target.value === "" ? Number.NaN : Number(event.target.value),
              })}
              className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-normal text-zinc-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              aria-label={`Amount per week in ${factors.find((factor) => factor.id === answer.factorId)?.unit ?? "selected units"}`}
            />
            <span className="mt-1 block text-xs font-normal text-zinc-500">
              {factors.find((factor) => factor.id === answer.factorId)?.unit ?? "Select a factor to see its unit"}
            </span>
          </label>
        </div>
      )}
    </section>
  );
}
