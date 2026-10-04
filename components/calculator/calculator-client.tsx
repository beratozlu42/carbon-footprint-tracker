"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CALCULATOR_CATEGORIES,
  INITIAL_CALCULATOR_VALUES,
} from "./constants";
import type { CalculatorCategory, CalculatorValues } from "./types";

export default function CalculatorClient() {
  const [values, setValues] = useState<CalculatorValues>(
    INITIAL_CALCULATOR_VALUES,
  );

  const total = CALCULATOR_CATEGORIES.reduce(
    (sum, category) => sum + values[category.id] * category.factor,
    0,
  );
  const resultStyles =
    total <= 100
      ? {
        panel: "bg-emerald-600 text-white shadow-emerald-600/20",
        label: "text-emerald-100",
        unit: "text-emerald-100",
        border: "border-white/20",
        description: "text-emerald-50",
        icon: "🌱",
      }
      : total <= 250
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

  const updateValue = (category: CalculatorCategory, value: string) => {
    const parsedValue = Number(value);
    setValues((current) => ({
      ...current,
      [category]: Number.isFinite(parsedValue) && parsedValue >= 0 ? parsedValue : 0,
    }));
  };

  const reset = () => setValues({ ...INITIAL_CALCULATOR_VALUES });

  return (
    <div className="mx-auto max-w-6xl px-6 py-12 lg:py-20">
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Quick estimate
        </p>
        <h1 className="mt-3 text-4xl font-bold tracking-tight text-zinc-900 sm:text-5xl">
          Start with a clearer picture.
        </h1>
        <p className="mt-5 text-lg leading-8 text-zinc-600">
          Enter a few weekly habits to estimate your footprint. No account is
          needed, and you can save a more detailed version once you sign in.
        </p>
      </div>

      <div className="mt-12 grid gap-8 lg:grid-cols-[1.3fr_0.7fr] lg:items-start">
        <section className="rounded-2xl border border-zinc-200 bg-white/85 p-6 shadow-sm sm:p-8">
          <div className="flex items-center justify-between gap-4 border-b border-zinc-100 pb-5">
            <div>
              <h2 className="text-xl font-semibold text-zinc-900">Your weekly footprint</h2>
              <p className="mt-1 text-sm text-zinc-500">Enter your own values and use the hints when you are unsure.</p>
            </div>
            <button
              type="button"
              onClick={reset}
              className="shrink-0 rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Reset
            </button>
          </div>

          <div className="mt-6 space-y-5">
            {CALCULATOR_CATEGORIES.map((category) => (
              <label key={category.id} className="block">
                <span className="flex items-center justify-between gap-4 text-sm font-medium text-zinc-800">
                  <span>{category.label}</span>
                  <span className="text-xs font-normal text-zinc-500">{category.unit}</span>
                </span>
                <span className="mt-2 block text-sm text-zinc-500">{category.description}</span>
                <span className="mt-1 block text-xs leading-5 text-emerald-700">{category.hint}</span>
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  value={values[category.id] || ""}
                  onChange={(event) => updateValue(category.id, event.target.value)}
                  className="mt-3 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
                />
              </label>
            ))}
          </div>
        </section>

        <div className="lg:sticky lg:top-24">
          <aside className={`rounded-2xl p-6 shadow-xl transition-colors duration-300 sm:p-8 ${resultStyles.panel}`}>
            <p className={`text-sm font-medium ${resultStyles.label}`}>Estimated weekly footprint</p>
            <div className="flex justify-between items-baseline gap-2">
              <p className="mt-4 text-5xl font-bold tracking-tight">{total.toFixed(1)}</p>
              <p className="text-5xl bg-white rounded-full p-2">{resultStyles.icon}</p>
            </div>
            <p className={`mt-1 text-sm ${resultStyles.unit}`}>kg CO₂e</p>

            <div className={`mt-8 border-t pt-6 ${resultStyles.border}`}>
              <p className={`text-sm leading-6 ${resultStyles.description}`}>
                This is a starting estimate using standard factors. Your saved tracker can use detailed activities and goals for a more personal result.
              </p>
            </div>
          </aside>

          <aside className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 space-y-2 shadow-sm sm:p-8">
            <h2 className="text-3xl font-semibold text-gray-600 border-b border-zinc-200 pb-2">Easier calculations when you sign up.</h2>
            <p className="text-sm text-zinc-500">
              Sign up for a free account to save your footprint and get more personalized estimates.
            </p>
            <p className="mt-2 text-sm text-zinc-500">
              AI helps turn your descriptions into structured data, making tracking <span className="font-semibold text-emerald-500">quick</span> and <span className="font-semibold text-emerald-500">easy</span>. Set goals, track your progress, and work towards reducing your carbon footprint over time.
            </p>

            <Link
              href="/login?next=/dashboard"
              className="mt-6 block rounded-lg px-4 py-3 bg-emerald-600 text-white text-center text-sm font-semibold transition hover:bg-emerald-700"
            >
              Save your footprint
            </Link>
          </aside>
        </div>
      </div>
    </div>
  );
}
