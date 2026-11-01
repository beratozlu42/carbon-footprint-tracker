"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

type Props = {
  monthTotalKgCo2e: number;
  yearlyGoalKgCo2e: number | null;
  categoryCount: number;
  assessmentTotalKgCo2e: number | null;
  assessmentDate: string | null;
  assessmentByCategory: Record<string, number>;
};

type Tone = "emerald" | "sky" | "amber" | "teal";
type Chart = "comparison" | "breakdown" | "progress";

type Stat = {
  title: string;
  value: string;
  hint: string;
  tone: Tone;
  chart?: Chart;
};

function StatChart({
  type,
  monthTotalKgCo2e,
  monthlyGoalKgCo2e,
  assessmentByCategory,
}: {
  type: Chart;
  monthTotalKgCo2e: number;
  monthlyGoalKgCo2e: number | null;
  assessmentByCategory: Record<string, number>;
}) {
  if (type === "breakdown") {
    const categories = Object.entries(assessmentByCategory)
      .sort(([, first], [, second]) => second - first)
      .slice(0, 3);
    const maxValue = Math.max(...categories.map(([, amount]) => amount), 0);

    return (
      <div
        role="img"
        aria-label={`Largest baseline categories: ${categories.map(([name, amount]) => `${name}, ${amount.toFixed(1)} kilograms`).join("; ") || "no category data yet"}`}
        className="w-28 shrink-0 space-y-3 sm:w-40"
      >
        {categories.length ? categories.map(([name, amount]) => (
          <div key={name}>
            <div className="mb-1 flex justify-between gap-2 text-[10px] font-semibold text-white/85 sm:text-xs">
              <span className="truncate">{name}</span>
              <span className="shrink-0 tabular-nums">{amount.toFixed(0)}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-white/25">
              <div
                className="h-full rounded-full bg-white"
                style={{ width: `${maxValue > 0 ? (amount / maxValue) * 100 : 0}%` }}
              />
            </div>
          </div>
        )) : (
          <p className="text-right text-xs font-medium text-white/75">No category data yet</p>
        )}
      </div>
    );
  }

  if (type === "progress") {
    const progress = monthlyGoalKgCo2e && monthlyGoalKgCo2e > 0
      ? Math.min(100, (monthTotalKgCo2e / monthlyGoalKgCo2e) * 100)
      : 0;

    return (
      <div
        role="img"
        aria-label={monthlyGoalKgCo2e
          ? `${monthTotalKgCo2e.toFixed(1)} kilograms this month out of a ${monthlyGoalKgCo2e.toFixed(1)} kilogram monthly goal`
          : "Set a monthly goal to track progress"}
        className="w-28 shrink-0 sm:w-40"
      >
        <div className="mb-2 flex items-center justify-between text-[10px] font-semibold text-white/85 sm:text-xs">
          <span>This month</span>
          <span className="tabular-nums">{monthlyGoalKgCo2e ? `${Math.round(progress)}%` : "—"}</span>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white/25">
          <div className="h-full rounded-full bg-white transition-[width]" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-2 flex justify-between text-[10px] text-white/75 sm:text-xs">
          <span>{monthTotalKgCo2e.toFixed(0)} kg</span>
          <span>{monthlyGoalKgCo2e ? `${monthlyGoalKgCo2e.toFixed(0)} kg goal` : "No goal set"}</span>
        </div>
      </div>
    );
  }

  const bars = [
    { label: "This month", amount: monthTotalKgCo2e },
    { label: "Monthly goal", amount: monthlyGoalKgCo2e },
  ].filter((bar): bar is { label: string; amount: number } => bar.amount !== null);
  const maxValue = Math.max(...bars.map(({ amount }) => amount), 0);

  return (
    <div
      role="img"
      aria-label={`Monthly emissions compared with goal: ${bars.map(({ label, amount }) => `${label}, ${amount.toFixed(1)} kilograms`).join("; ")}`}
      className="flex h-28 w-28 shrink-0 items-end justify-center gap-3 sm:h-36 sm:w-40 sm:gap-5"
    >
      {bars.map(({ label, amount }, index) => (
        <div key={label} className="flex h-full w-9 flex-col items-center justify-end sm:w-12">
          <div className="flex h-[78%] w-full items-end border-b border-white/40">
            <div
              className={`w-full rounded-t-lg ${index === 0 ? "bg-white" : "bg-white/35"}`}
              style={{ height: `${maxValue > 0 ? (amount / maxValue) * 100 : 0}%` }}
            />
          </div>
          <span className="mt-2 whitespace-nowrap text-[9px] font-semibold text-white/85 sm:text-[10px]">
            {label === "This month" ? "Actual" : "Goal"}
          </span>
        </div>
      ))}
    </div>
  );
}

function Card({
  title,
  value,
  hint,
  tone,
  chart,
  monthTotalKgCo2e,
  monthlyGoalKgCo2e,
  assessmentByCategory,
}: Stat & {
  monthTotalKgCo2e: number;
  monthlyGoalKgCo2e: number | null;
  assessmentByCategory: Record<string, number>;
}) {
  const tones = {
    emerald: "from-emerald-600 via-green-600 to-lime-500",
    sky: "from-blue-600 via-indigo-600 to-violet-500",
    amber: "from-orange-500 via-amber-500 to-yellow-400",
    teal: "from-teal-600 via-cyan-600 to-sky-500",
  } as const;

  return (
    <div className={`relative flex min-h-64 flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br p-8 text-white shadow-xl shadow-zinc-900/10 sm:min-h-72 sm:p-10 ${tones[tone]}`}>
      <div aria-hidden="true" className="absolute -right-12 -top-16 size-56 rounded-full bg-white/10 blur-2xl" />
      <div className="relative flex flex-1 items-center justify-between gap-3 sm:gap-6">
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/85">{title}</p>
          <p className="mt-6 text-3xl font-bold leading-tight tracking-tight tabular-nums sm:text-4xl lg:text-5xl">{value}</p>
        </div>
        {chart && (
          <StatChart
            type={chart}
            monthTotalKgCo2e={monthTotalKgCo2e}
            monthlyGoalKgCo2e={monthlyGoalKgCo2e}
            assessmentByCategory={assessmentByCategory}
          />
        )}
      </div>
      <p className="relative mt-8 text-sm font-medium text-white/85">{hint}</p>
    </div>
  );
}

export default function DashboardStats({
  monthTotalKgCo2e,
  yearlyGoalKgCo2e,
  categoryCount,
  assessmentTotalKgCo2e,
  assessmentDate,
  assessmentByCategory,
}: Props) {
  const monthlyGoalKgCo2e = yearlyGoalKgCo2e && yearlyGoalKgCo2e > 0
    ? yearlyGoalKgCo2e / 12
    : null;
  const goalPct =
    monthlyGoalKgCo2e
      ? Math.min(100, Math.round((monthTotalKgCo2e / monthlyGoalKgCo2e) * 100))
      : null;

  const cards: Stat[] = [
    {
      title: "Saved activity this month",
      value: `${monthTotalKgCo2e.toFixed(1)} kg CO₂e`,
      hint: "Logged estimates only; routine forecasts are shown in Progress",
      tone: "emerald",
      chart: "comparison",
    },
    {
      title: "Initial footprint",
      value: assessmentTotalKgCo2e === null ? "Not set" : `${assessmentTotalKgCo2e.toFixed(1)} kg CO₂e`,
      hint: assessmentDate ? `Assessment date: ${assessmentDate}` : "Complete the footprint wizard",
      tone: "teal",
      chart: "breakdown",
    },
    {
      title: "Monthly goal",
      value: yearlyGoalKgCo2e ? `${(yearlyGoalKgCo2e / 12).toFixed(0)} kg / month` : "Not set yet",
      hint: goalPct !== null ? `${goalPct}% of this month’s goal` : "Add a goal in your profile",
      tone: "sky",
      chart: "progress",
    },
    {
      title: "Categories tracked",
      value: `${categoryCount}`,
      hint: "with at least one log this month",
      tone: "amber",
    },
  ];
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setActiveIndex((index) => (index + 1) % cards.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [cards.length]);

  function showCard(direction: -1 | 1) {
    setActiveIndex((index) => (index + direction + cards.length) % cards.length);
  }

  return (
    <section aria-label="Dashboard statistics" aria-roledescription="carousel" className="mb-8">
      <div className="flex items-center gap-3 sm:gap-5">
        <button
          type="button"
          aria-label="Show previous statistic"
          onClick={() => showCard(-1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-sm transition hover:border-emerald-600 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 sm:size-12"
        >
          <ChevronLeft aria-hidden="true" size={22} />
        </button>

        <div className="min-w-0 flex-1" aria-live="off">
          <div role="group" aria-roledescription="slide" aria-label={`${activeIndex + 1} of ${cards.length}`}>
            <Card
              {...cards[activeIndex]}
              monthTotalKgCo2e={monthTotalKgCo2e}
              monthlyGoalKgCo2e={monthlyGoalKgCo2e}
              assessmentByCategory={assessmentByCategory}
            />
          </div>
        </div>

        <button
          type="button"
          aria-label="Show next statistic"
          onClick={() => showCard(1)}
          className="flex size-11 shrink-0 items-center justify-center rounded-full border border-zinc-200 bg-white text-zinc-800 shadow-sm transition hover:border-emerald-600 hover:text-emerald-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 sm:size-12"
        >
          <ChevronRight aria-hidden="true" size={22} />
        </button>
      </div>

      <div className="mt-5 flex justify-center gap-2" aria-label="Choose a statistic">
        {cards.map((card, index) => (
          <button
            key={card.title}
            type="button"
            aria-label={`Show ${card.title}`}
            aria-current={index === activeIndex ? "true" : undefined}
            onClick={() => setActiveIndex(index)}
            className={`h-2.5 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
              index === activeIndex ? "w-8 bg-emerald-700" : "w-2.5 bg-zinc-300 hover:bg-zinc-400"
            }`}
          />
        ))}
      </div>
    </section>
  );
}