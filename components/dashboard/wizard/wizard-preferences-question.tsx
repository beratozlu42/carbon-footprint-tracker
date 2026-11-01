import { categoryLabel } from "@/components/dashboard/constants";
import type {
  FocusCategory,
  WizardPreferenceAnswers,
} from "@/lib/user-preferences";
import type { WizardPreferenceStepId } from "./types";

type Props = {
  step: Extract<WizardPreferenceStepId, "cadence" | "goal" | "time" | "focus" | "recommendations">;
  preferences: WizardPreferenceAnswers;
  onPreferencesChange: (preferences: WizardPreferenceAnswers) => void;
};

const categories: FocusCategory[] = ["transport", "energy", "food", "travel", "shopping"];

const options = {
  cadence: [
    { value: "daily", label: "Daily", description: "Check in with your activities each day." },
    { value: "weekly", label: "Weekly", description: "Check in with your activities once a week." },
  ],
  goal: [
    { value: "understand_footprint", label: "Understand my carbon footprint" },
    { value: "reduce_footprint", label: "Reduce my carbon footprint" },
    { value: "track_habits", label: "Track my habits" },
    { value: "learn_sustainable_lifestyle", label: "Learn about a sustainable lifestyle" },
  ],
  time: [
    { value: "as_little_as_possible", label: "As little time as possible" },
    { value: "about_one_minute_daily", label: "About 1 minute a day" },
    { value: "more_details", label: "I’m happy to enter more details" },
  ],
  recommendations: [
    { value: "quick_tips", label: "Quick tips" },
    { value: "detailed", label: "Detailed recommendations" },
    { value: "weekly_challenges", label: "Small weekly challenges" },
    { value: "none", label: "No recommendations" },
  ],
} as const;

export default function WizardPreferencesQuestion({
  step,
  preferences,
  onPreferencesChange,
}: Props) {
  if (step === "focus") {
    return (
      <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-2xl font-semibold text-zinc-900">What would you like help improving?</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Select any areas you care about. You can change this later.
        </p>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          {categories.map((category) => {
            const checked = preferences.focusCategories.includes(category);
            return (
              <label
                key={category}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-4 ${
                  checked ? "border-emerald-600 bg-emerald-50" : "border-zinc-200"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(event) => {
                    const focusCategories = event.target.checked
                      ? [...preferences.focusCategories, category]
                      : preferences.focusCategories.filter((item) => item !== category);
                    onPreferencesChange({ ...preferences, focusCategories });
                  }}
                  className="h-4 w-4 accent-emerald-700"
                />
                <span className="font-medium text-zinc-900">{categoryLabel[category]}</span>
              </label>
            );
          })}
        </div>
        <p className="mt-4 text-xs text-zinc-500">You can continue without selecting an area.</p>
      </section>
    );
  }

  const questionOptions = options[step];
  const selectedValue = step === "cadence"
    ? preferences.checkInFrequency
    : step === "goal"
      ? preferences.mainGoal
      : step === "time"
        ? preferences.timeCommitment
        : preferences.recommendationStyle;

  const updateSelection = (value: string) => {
    if (step === "cadence") {
      onPreferencesChange({ ...preferences, checkInFrequency: value as "daily" | "weekly" });
    } else if (step === "goal") {
      onPreferencesChange({ ...preferences, mainGoal: value as WizardPreferenceAnswers["mainGoal"] });
    } else if (step === "time") {
      onPreferencesChange({ ...preferences, timeCommitment: value as WizardPreferenceAnswers["timeCommitment"] });
    } else {
      onPreferencesChange({ ...preferences, recommendationStyle: value as WizardPreferenceAnswers["recommendationStyle"] });
    }
  };

  const titles = {
    cadence: "How often would you like to check in?",
    goal: "What’s your main goal?",
    time: "How much time would you like to spend?",
    recommendations: "How would you like to receive recommendations?",
  };

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-2xl font-semibold text-zinc-900">{titles[step]}</h2>
      {step !== "cadence" && <p className="mt-2 text-sm text-zinc-600">This question is optional.</p>}
      <div className="mt-6 space-y-3" role="radiogroup" aria-label={titles[step]}>
        {questionOptions.map((option) => {
          const selected = selectedValue === option.value;
          return (
            <button
              key={option.value}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => updateSelection(option.value)}
              className={`w-full rounded-xl border p-4 text-left font-medium transition focus:outline-none focus:ring-2 focus:ring-emerald-500/40 ${
                selected ? "border-emerald-600 bg-emerald-50 text-emerald-900" : "border-zinc-200 text-zinc-900 hover:border-emerald-400"
              }`}
            >
              {option.label}
              {"description" in option && (
                <span className="mt-1 block text-sm font-normal text-zinc-600">{option.description}</span>
              )}
            </button>
          );
        })}
      </div>
      {step !== "cadence" && <p className="mt-4 text-xs text-zinc-500">You can continue without choosing an option.</p>}
    </section>
  );
}
