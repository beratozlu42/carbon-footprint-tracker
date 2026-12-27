"use client";

import Link from "next/link";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  CalendarDays,
  ChartNoAxesCombined,
  Leaf,
  MoveRight,
  Sparkles,
} from "lucide-react";
import { categoryLabel } from "@/components/dashboard/constants";
import type { StatsPageData } from "@/services/dashboard/stats-service";
import { splitCategoryTrendSegments } from "@/lib/carbon/stats";

const categoryColors: Record<string, { bar: string; text: string; line: string }> = {
  transport: { bar: "bg-sky-500", text: "text-sky-700", line: "#0ea5e9" },
  energy: { bar: "bg-amber-500", text: "text-amber-700", line: "#f59e0b" },
  food: { bar: "bg-emerald-500", text: "text-emerald-700", line: "#10b981" },
  travel: { bar: "bg-violet-500", text: "text-violet-700", line: "#8b5cf6" },
  shopping: { bar: "bg-rose-500", text: "text-rose-700", line: "#f43f5e" },
};

const formatNumber = (value: number, maximumFractionDigits = 1) =>
  new Intl.NumberFormat("en", { maximumFractionDigits }).format(value);

const statsTabs = [
  { id: "overview", label: "Overview" },
  { id: "categories", label: "Categories" },
  { id: "benchmark", label: "Benchmark" },
  { id: "activity", label: "Activity" },
] as const;

type StatsTab = (typeof statsTabs)[number]["id"];

function WeeklyTrendChart({ data }: { data: StatsPageData }) {
  const width = 760;
  const height = 270;
  const padding = { top: 20, right: 14, bottom: 38, left: 48 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;
  const loggedValues = data.weeks.flatMap((week) => week.totalKgCo2e === null ? [] : [week.totalKgCo2e]);
  const maxValue = Math.max(data.baselineTotalKgCo2e ?? 0, ...loggedValues, 1);
  const axisMax = Math.ceil(maxValue / 10) * 10 || 10;
  const x = (index: number) => padding.left + (chartWidth * index) / (data.weeks.length - 1);
  const y = (value: number) => padding.top + chartHeight - (value / axisMax) * chartHeight;
  const points = data.weeks.flatMap((week, index) =>
    week.totalKgCo2e === null ? [] : [{ index, x: x(index), y: y(week.totalKgCo2e), value: week.totalKgCo2e, label: week.label }],
  );
  const segments: typeof points[] = [];
  for (const point of points) {
    const segment = segments[segments.length - 1];
    if (!segment || point.index !== segment[segment.length - 1].index + 1) segments.push([]);
    segments[segments.length - 1].push(point);
  }
  const baselineY = data.baselineTotalKgCo2e === null ? null : y(data.baselineTotalKgCo2e);

  return (
    <div className="mt-7">
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-sky-400" />
          Saved activity and routine estimates
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-0 w-4 border-t border-dashed border-slate-400" />
          No recorded data (gap)
        </span>
        {data.baselineTotalKgCo2e !== null && (
          <span className="inline-flex items-center gap-2">
            <span className="h-0 w-4 border-t border-dashed border-slate-500" />
            Starting estimate
          </span>
        )}
      </div>
      <div className="overflow-hidden">
        <svg
          className="h-auto w-full overflow-visible"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Recorded CO₂e emissions from saved activity and routine estimates by week over the last 12 weeks. Weeks without data are shown as gaps."
        >
          <defs>
            <linearGradient id="stats-area" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#38bdf8" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[0, 0.5, 1].map((fraction) => {
            const value = axisMax * fraction;
            const lineY = y(value);
            return (
              <g key={fraction}>
                <line x1={padding.left} x2={width - padding.right} y1={lineY} y2={lineY} stroke="#3f3f46" strokeDasharray="3 5" />
                <text x={padding.left - 10} y={lineY + 4} textAnchor="end" fill="#a1a1aa" fontSize="11">
                  {formatNumber(value, 0)}
                </text>
              </g>
            );
          })}
          {baselineY !== null && (
            <line x1={padding.left} x2={width - padding.right} y1={baselineY} y2={baselineY} stroke="#71717a" strokeDasharray="5 5" />
          )}
          {segments.map((segment) => {
            const linePath = segment.map((point, index) =>
              `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`,
            ).join(" ");
            const areaPath = `${linePath} L ${segment[segment.length - 1].x} ${padding.top + chartHeight} L ${segment[0].x} ${padding.top + chartHeight} Z`;
            return (
              <g key={segment[0].index}>
                <path d={areaPath} fill="url(#stats-area)" />
                <path d={linePath} fill="none" stroke="#38bdf8" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              </g>
            );
          })}
          {data.weeks.map((week, index) => (
            <g key={week.startDate}>
              {week.totalKgCo2e !== null ? (
                <circle cx={x(index)} cy={y(week.totalKgCo2e)} r="4.5" fill="#111827" stroke="#38bdf8" strokeWidth="3">
                  <title>{`${week.label}: ${formatNumber(week.totalKgCo2e)} kg CO₂e`}</title>
                </circle>
              ) : null}
              {index % 2 === 0 && (
                <text x={x(index)} y={height - 8} textAnchor="middle" fill="#a1a1aa" fontSize="10">
                  {week.label}
                </text>
              )}
            </g>
          ))}
        </svg>
      </div>
      <p className="mt-2 text-xs leading-5 text-slate-400">
        Partial weeks are not scaled up. Weeks without saved activity or routine data are left blank, not counted as zero. Routine estimates use your saved schedule; saved manual activities and routine adjustments are shown separately below. In weeks with new activity records, those records take precedence over older weekly check-ins to avoid counting both estimates.
      </p>
    </div>
  );
}

function CategoryComparison({ data }: { data: StatsPageData }) {
  const categories = [...new Set([
    ...Object.keys(data.baselineByCategory),
    ...data.categoryTrendWeeks.flatMap((week) => Object.keys(week.categories)),
  ])];
  const max = Math.max(
    ...data.categoryTrendWeeks.flatMap((week) => Object.values(week.categories)),
    1,
  );

  if (categories.length === 0) {
    return (
      <div className="flex min-h-48 flex-col items-center justify-center rounded-xl bg-zinc-50 px-6 text-center">
        <Leaf className="text-emerald-600" size={24} strokeWidth={1.7} />
        <p className="mt-3 text-sm font-medium text-zinc-800">Your categories will show up here</p>
        <p className="mt-1 max-w-xs text-xs leading-5 text-zinc-500">Complete your footprint assessment and record activities to see where your impact comes from.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-xs font-medium text-zinc-500">
        Weekly totals · kg CO₂e per calendar week · last 12 weeks
      </p>
      {categories.map((category) => {
        const color = categoryColors[category] ?? {
          bar: "bg-zinc-400",
          text: "text-zinc-600",
          line: "#a1a1aa",
        };
        const baseline = data.baselineByCategory[category];
        const values = data.categoryTrendWeeks.map((week) => week.categories[category] ?? null);
        const segments = splitCategoryTrendSegments(values).map((segment) =>
          segment.map(({ index, value }) => ({
                index,
                x: 42 + (548 * index) / Math.max(data.categoryTrendWeeks.length - 1, 1),
                y: 76 - (value / max) * 62,
                value,
                label: data.categoryTrendWeeks[index].label,
              })),
        );
        const points = segments.flat();
        const latestPoint = [...points].reverse()[0];

        return (
          <div key={category} className="rounded-2xl border border-zinc-100 p-4 sm:p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <span className={`text-sm font-semibold ${color.text}`}>{categoryLabel[category] ?? category}</span>
              <span className="text-xs tabular-nums text-zinc-500">
                {latestPoint
                  ? `Latest data (${latestPoint.label}): ${formatNumber(latestPoint.value)} kg CO₂e`
                  : "No data in this period"}
              </span>
            </div>
            <div className="mt-2 text-xs text-zinc-400">
              {baseline !== undefined
                ? `Onboarding baseline: ${formatNumber(baseline)} kg CO₂e/week`
                : "Not included in the onboarding baseline"}
            </div>
            {points.length > 0 ? (
              <svg
                className="mt-3 h-auto w-full"
                viewBox="0 0 600 92"
                role="img"
                aria-label={`${categoryLabel[category] ?? category} weekly emissions trend in kg CO₂e. Missing category data is shown as gaps.`}
              >
                <line x1="42" x2="590" y1="76" y2="76" stroke="#e4e4e7" />
                <line x1="42" x2="590" y1="14" y2="14" stroke="#f4f4f5" strokeDasharray="3 4" />
                <text x="34" y="18" textAnchor="end" fill="#a1a1aa" fontSize="9">{formatNumber(max)}</text>
                <text x="34" y="80" textAnchor="end" fill="#a1a1aa" fontSize="9">0</text>
                {segments.map((segment) => {
                  const linePath = segment.map((point, index) =>
                    `${index === 0 ? "M" : "L"} ${point.x} ${point.y}`,
                  ).join(" ");
                  return (
                    <path
                      key={segment[0].index}
                      d={linePath}
                      fill="none"
                      stroke={color.line}
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  );
                })}
                {points.map((point) => (
                  <circle key={point.index} cx={point.x} cy={point.y} r="3.5" fill="white" stroke={color.line} strokeWidth="2">
                    <title>{`${point.label}: ${formatNumber(point.value)} kg CO₂e`}</title>
                  </circle>
                ))}
                <text x="42" y="91" fill="#a1a1aa" fontSize="9">{data.categoryTrendWeeks[0].label}</text>
                <text x="590" y="91" textAnchor="end" fill="#a1a1aa" fontSize="9">
                  {data.categoryTrendWeeks[data.categoryTrendWeeks.length - 1].label}
                </text>
              </svg>
            ) : (
              <p className="mt-4 rounded-xl bg-zinc-50 px-4 py-3 text-xs text-zinc-500">
                No activity or routine data is available for this category in these weeks.
              </p>
            )}
            <div className="mt-2 flex items-center justify-between gap-4 text-[10px] text-zinc-400">
              <span>Recorded and scheduled weekly amounts</span>
              <span>Scale: 0–{formatNumber(max)} kg</span>
            </div>
          </div>
        );
      })}
      <p className="text-xs leading-5 text-zinc-500">
        The onboarding baseline is a weekly estimate; trends show saved activity and scheduled routine amounts by calendar week. They are shown separately because their activity coverage may differ. Missing category data is left blank, and partial weeks are not scaled up.
      </p>
    </div>
  );
}

function FootprintBenchmarkComparison({ data }: { data: StatsPageData }) {
  const benchmark = data.footprintBenchmark;
  const userWeeklyKgCo2e = data.baselineTotalKgCo2e;

  if (userWeeklyKgCo2e === null) {
    return (
      <div className="rounded-2xl bg-zinc-50 p-6 text-center">
        <p className="text-sm font-medium text-zinc-800">Set a starting estimate to compare your footprint.</p>
        <Link href="/dashboard/wizard" className="mt-3 inline-flex text-sm font-semibold text-emerald-700 underline">
          Complete your footprint estimate
        </Link>
      </div>
    );
  }

  const averageWeeklyKgCo2e = benchmark.weeklyKgCo2ePerCapita;
  const axisMax = Math.ceil((Math.max(userWeeklyKgCo2e, averageWeeklyKgCo2e, 1) * 1.15) / 10) * 10;
  const chartWidth = 720;
  const chartHeight = 142;
  const padding = 28;
  const axisY = 70;
  const pointX = (value: number) => padding + ((chartWidth - padding * 2) * value) / axisMax;
  const userX = pointX(userWeeklyKgCo2e);
  const averageX = pointX(averageWeeklyKgCo2e);
  const differencePct = Math.round(((userWeeklyKgCo2e - averageWeeklyKgCo2e) / averageWeeklyKgCo2e) * 100);
  const comparison = Math.abs(differencePct) <= 5
    ? "Your estimate is close to this reference average."
    : `Your estimate is ${Math.abs(differencePct)}% ${differencePct > 0 ? "above" : "below"} this reference average.`;
  const chartLabel = `Weekly starting estimate: ${formatNumber(userWeeklyKgCo2e)} kg CO2e. ${benchmark.location} average: ${formatNumber(averageWeeklyKgCo2e)} kg CO2e per week.`;

  return (
    <section className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">A reference point</p>
          <h2 className="mt-2 text-xl font-semibold tracking-tight text-zinc-900">Your estimate vs. average</h2>
          <p className="mt-1 text-sm leading-6 text-zinc-500">
            Compare your weekly starting estimate with the per-person average for {benchmark.location}.
          </p>
        </div>
        <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-right">
          <p className="text-xs font-medium text-emerald-800">Reference year</p>
          <p className="mt-1 text-lg font-semibold tabular-nums text-emerald-950">{benchmark.referenceYear}</p>
        </div>
      </div>

      {benchmark.fallbackReason && (
        <p className="mt-5 rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">
          {benchmark.fallbackReason === "missing_country"
            ? "No country is saved in your profile, so this uses the global average."
            : "A country average is not available for your profile location, so this uses the global average."}
        </p>
      )}

      <div className="mt-7 grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-sky-50 p-4">
          <p className="text-xs font-medium text-sky-800">Your starting estimate</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-sky-950">
            {formatNumber(userWeeklyKgCo2e)} <span className="text-sm font-medium">kg CO₂e/week</span>
          </p>
        </div>
        <div className="rounded-2xl bg-emerald-50 p-4">
          <p className="text-xs font-medium text-emerald-800">{benchmark.location} average</p>
          <p className="mt-1 text-2xl font-semibold tabular-nums text-emerald-950">
            {formatNumber(averageWeeklyKgCo2e)} <span className="text-sm font-medium">kg CO₂e/week</span>
          </p>
        </div>
      </div>

      <div className="mt-7">
        <div className="mb-2 flex flex-wrap gap-x-6 gap-y-2 text-xs font-medium text-zinc-600">
          <span className="inline-flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-sky-600" />
            You
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="h-4 border-l-2 border-dashed border-emerald-600" />
            {benchmark.location} average
          </span>
        </div>
        <svg
          className="h-auto w-full"
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          role="img"
          aria-label={chartLabel}
        >
          <line
            x1={padding}
            x2={chartWidth - padding}
            y1={axisY}
            y2={axisY}
            stroke="#e4e4e7"
            strokeWidth="8"
            strokeLinecap="round"
          />
          <line
            x1={averageX}
            x2={averageX}
            y1="35"
            y2="104"
            stroke="#059669"
            strokeWidth="3"
            strokeDasharray="5 5"
          />
          <circle cx={userX} cy={axisY} r="9" fill="#0284c7" stroke="white" strokeWidth="3">
            <title>{`Your estimate: ${formatNumber(userWeeklyKgCo2e)} kg CO₂e per week`}</title>
          </circle>
          {[0, axisMax].map((value) => (
            <text
              key={value}
              x={pointX(value)}
              y="132"
              textAnchor={value === 0 ? "start" : "end"}
              fill="#71717a"
              fontSize="12"
            >
              {formatNumber(value, 0)} kg/week
            </text>
          ))}
        </svg>
      </div>

      <p className="mt-3 rounded-2xl bg-zinc-50 p-4 text-sm leading-6 text-zinc-700">{comparison}</p>
      <p className="mt-4 text-xs leading-5 text-zinc-500">
        Your estimate covers selected personal activities; the reference is an economy-wide consumption average per person. Use it as context, not a like-for-like rating. The weekly reference is the annual per-person figure divided by 52.
        {benchmark.basis === "global" && benchmark.globalCountriesIncluded && benchmark.globalPopulationCoverage && (
          <> The global estimate is population-weighted from {benchmark.globalCountriesIncluded} country values covering about {formatNumber(benchmark.globalPopulationCoverage / 1_000_000_000)} billion people.</>
        )}
      </p>
      <a
        href={benchmark.source.url}
        target="_blank"
        rel="noreferrer"
        className="mt-4 inline-flex text-xs font-semibold text-emerald-800 underline decoration-emerald-300 underline-offset-2 hover:text-emerald-950"
      >
        Source: {benchmark.source.label}
      </a>
    </section>
  );
}

export default function StatsPageContent({ data }: { data: StatsPageData }) {
  const loggedWeeks = data.weeks.filter((week) => week.totalKgCo2e !== null);
  const latestWeek = [...loggedWeeks].reverse()[0];
  const latestWeekIsComplete = Boolean(latestWeek && (latestWeek.trackedDays === 7 || latestWeek.usedWeeklyLegacy));
  const changePercent = latestWeekIsComplete && latestWeek && data.baselineTotalKgCo2e && data.baselineTotalKgCo2e > 0
    ? Math.round(((latestWeek.totalKgCo2e! - data.baselineTotalKgCo2e) / data.baselineTotalKgCo2e) * 100)
    : null;
  const [activeTab, setActiveTab] = useState<StatsTab>("overview");
  const tabPrefix = useId();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % statsTabs.length;
    if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + statsTabs.length) % statsTabs.length;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = statsTabs.length - 1;
    if (nextIndex === null) return;

    event.preventDefault();
    setActiveTab(statsTabs[nextIndex].id);
    tabRefs.current[nextIndex]?.focus();
  }

  return (
    <main className="mx-auto min-w-0 max-w-7xl space-y-8 px-4 py-7 sm:px-6 lg:px-10 lg:py-10 animation-fade-in">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">Your impact, over time</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-zinc-950 sm:text-4xl">Progress at a glance</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-zinc-500">
            Activities and saved routines help you understand your estimated footprint, {data.displayName}.
          </p>
        </div>
        <Link
          href={data.baselineTotalKgCo2e === null ? "/dashboard/wizard" : "/dashboard/check-in"}
          className="inline-flex w-fit items-center gap-2 rounded-full bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800"
        >
          {data.baselineTotalKgCo2e === null ? "Set your starting point" : "Add activities"} <MoveRight size={16} aria-hidden="true" />
        </Link>
      </header>

      <div className="space-y-6">
        <div
          role="tablist"
          aria-label="Progress statistics"
          className="grid grid-cols-2 gap-1 rounded-2xl bg-zinc-100 p-1 md:inline-grid md:min-w-[38rem] md:grid-cols-4"
        >
          {statsTabs.map((tab, index) => (
            <button
              key={tab.id}
              ref={(element) => { tabRefs.current[index] = element; }}
              id={`${tabPrefix}-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`${tabPrefix}-${tab.id}-panel`}
              tabIndex={activeTab === tab.id ? 0 : -1}
              onClick={() => setActiveTab(tab.id)}
              onKeyDown={(event) => handleTabKeyDown(event, index)}
              className={`whitespace-nowrap rounded-xl px-3 py-3 text-sm font-semibold transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 md:px-4 ${
                activeTab === tab.id
                  ? "bg-white text-emerald-900 shadow-sm"
                  : "text-zinc-500 hover:bg-white/70 hover:text-zinc-800"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <section
          id={`${tabPrefix}-overview-panel`}
          role="tabpanel"
          aria-labelledby={`${tabPrefix}-overview`}
          tabIndex={0}
          hidden={activeTab !== "overview"}
          className="space-y-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
      <section className="relative overflow-hidden rounded-3xl bg-[#111827] p-6 text-white shadow-[0_20px_60px_-35px_rgba(0,0,0,0.75)] sm:p-8 lg:p-9">
        <div className="pointer-events-none absolute -right-16 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -right-2 -top-10 h-52 w-52 rounded-full border border-white/10" />
        <div className="relative grid gap-8 lg:grid-cols-[0.85fr_1.4fr] lg:items-center lg:gap-12">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-sky-100">
              <Sparkles size={14} aria-hidden="true" /> Your last 12 weeks
            </div>
            <p className="mt-7 text-sm font-medium text-slate-300">Estimated emissions in the last 12 weeks</p>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-5xl font-semibold tracking-tight tabular-nums sm:text-6xl">{formatNumber(data.totalKgCo2e)}</span>
              <span className="text-sm font-medium text-slate-300">kg CO₂e</span>
            </div>
            <p className="mt-3 max-w-sm text-sm leading-6 text-slate-300">
              {loggedWeeks.length === 0
                ? "Your trend will appear after you record activities or add a recurring routine."
                : `${loggedWeeks.length} ${loggedWeeks.length === 1 ? "week has" : "weeks have"} recorded or scheduled estimates. Partial weeks are not scaled.`}
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3">
                <p className="text-xs text-slate-400">Days with saved entries</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{data.trackedDayCount}</p>
              </div>
              {latestWeek && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3">
                  <p className="text-xs text-slate-400">Latest week</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{formatNumber(latestWeek.totalKgCo2e!)} <span className="text-xs font-normal text-slate-400">kg</span></p>
                </div>
              )}
              <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3">
                <p className="text-xs text-slate-400">Manual and check-in estimates</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatNumber(data.manualTotalKgCo2e)} <span className="text-xs font-normal text-slate-400">kg</span></p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3">
                <p className="text-xs text-slate-400">Routine estimates</p>
                <p className="mt-1 text-lg font-semibold tabular-nums">{formatNumber(data.routineTotalKgCo2e)} <span className="text-xs font-normal text-slate-400">kg</span></p>
              </div>
              {changePercent !== null && (
                <div className="rounded-2xl border border-white/10 bg-white/[0.07] px-4 py-3">
                  <p className="text-xs text-slate-400">vs. starting point</p>
                  <p className="mt-1 inline-flex items-center gap-1 text-lg font-semibold tabular-nums">
                    {changePercent <= 0 ? <ArrowDownRight size={17} /> : <ArrowUpRight size={17} />}
                    {Math.abs(changePercent)}%
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="min-w-0 rounded-2xl border border-white/10 bg-black/20 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold">Recorded CO₂e Emissions</h2>
                <p className="mt-1 text-xs text-slate-400">Saved activity and routine estimates; missing weeks are gaps</p>
              </div>
              <ChartNoAxesCombined className="text-sky-300" size={20} strokeWidth={1.7} aria-hidden="true" />
            </div>
            <WeeklyTrendChart data={data} />
          </div>
        </div>
      </section>

      {data.previousPeriodChangePct !== null && (
        <section className="rounded-2xl border border-zinc-200 bg-white p-5 text-sm text-zinc-700">
          Compared with the previous complete recorded week, estimates are{" "}
          <strong>{Math.abs(data.previousPeriodChangePct)}% {data.previousPeriodChangePct < 0 ? "lower" : "higher"}</strong>.
          This comparison is shown only when both weeks have full tracking coverage.
        </section>
      )}

      {data.hasMissingRoutineFactors && (
        <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Some recurring routines have no saved emission-factor snapshot and are excluded from totals until updated.
        </p>
      )}

      {data.recommendations.length > 0 && (
        <section className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
            Based on your activity
          </p>
          <h2 className="mt-2 font-semibold text-zinc-900">Suggestions to explore</h2>
          <p className="mt-1 text-sm leading-6 text-zinc-600">
            These suggestions use estimated emissions and are not guaranteed reductions.
          </p>
          <ol className="mt-4 space-y-3">
            {data.recommendations.map((recommendation) => (
              <li
                key={recommendation.id}
                className="rounded-xl border border-emerald-100 bg-white p-4"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-semibold text-zinc-900">{recommendation.title}</h3>
                  {recommendation.relatedCategory && (
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-medium text-emerald-800">
                      {categoryLabel[recommendation.relatedCategory] ??
                        recommendation.relatedCategory}
                    </span>
                  )}
                  {recommendation.relatedActivityType && (
                    <span className="text-xs text-zinc-500">
                      {recommendation.relatedActivityType}
                    </span>
                  )}
                </div>
                <p className="mt-2 text-sm leading-6 text-zinc-700">
                  {recommendation.description}
                </p>
                <p className="mt-2 text-xs leading-5 text-zinc-500">
                  Why this was suggested: {recommendation.reason}
                </p>
                <Link
                  href={recommendation.actionHref}
                  className="mt-3 inline-flex text-sm font-semibold text-emerald-800 underline"
                >
                  {recommendation.actionLabel}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      )}

        </section>

        <section
          id={`${tabPrefix}-categories-panel`}
          role="tabpanel"
          aria-labelledby={`${tabPrefix}-categories`}
          tabIndex={0}
          hidden={activeTab !== "categories"}
          className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
          <section className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">Where it comes from</p>
                <h2 className="mt-2 text-xl font-semibold tracking-tight text-zinc-900">Your footprint by category</h2>
                <p className="mt-1 text-sm text-zinc-500">View the onboarding baseline and weekly emissions trends by category.</p>
              </div>
              <div className="rounded-2xl bg-emerald-50 p-3 text-emerald-700">
                <Leaf size={20} strokeWidth={1.8} aria-hidden="true" />
              </div>
            </div>
            <div className="mt-7">
              <CategoryComparison data={data} />
            </div>
          </section>
        </section>

        <section
          id={`${tabPrefix}-benchmark-panel`}
          role="tabpanel"
          aria-labelledby={`${tabPrefix}-benchmark`}
          tabIndex={0}
          hidden={activeTab !== "benchmark"}
          className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
          <FootprintBenchmarkComparison data={data} />
        </section>

        <section
          id={`${tabPrefix}-activity-panel`}
          role="tabpanel"
          aria-labelledby={`${tabPrefix}-activity`}
          tabIndex={0}
          hidden={activeTab !== "activity"}
          className="space-y-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700"
        >
        <section className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">A strong habit</p>
              <h2 className="mt-2 text-xl font-semibold tracking-tight text-zinc-900">Tracking coverage</h2>
            </div>
            <div className="rounded-2xl bg-sky-50 p-3 text-sky-700">
              <CalendarDays size={20} strokeWidth={1.8} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-7 flex items-end gap-3">
            <span className="text-5xl font-semibold tracking-tight tabular-nums text-zinc-950">{data.trackedDayCount}</span>
            <span className="mb-1 text-sm text-zinc-500">days with saved entries</span>
          </div>
          <div className="mt-5 grid grid-cols-12 gap-1.5" aria-label={`${data.trackedDayCount} days with saved entries in the last 12 weeks`}>
            {data.weeks.map((week) => (
              <div key={week.startDate} className="flex flex-col gap-1" title={`${week.label}: ${week.trackedDays} days with saved entries`}>
                {Array.from({ length: 7 }, (_, day) => {
                  const date = new Date(`${week.startDate}T00:00:00.000Z`);
                  date.setUTCDate(date.getUTCDate() + day);
                  return (
                    <span
                      key={day}
                      className={`h-2.5 rounded-[3px] ${week.trackedDates.includes(date.toISOString().slice(0, 10)) ? "bg-emerald-500" : "bg-zinc-100"}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-3 flex justify-between text-[10px] font-medium uppercase tracking-wider text-zinc-400">
            <span>12 weeks ago</span><span>Each column is a week</span>
          </div>
          <p className="mt-5 rounded-2xl bg-zinc-50 p-4 text-sm leading-6 text-zinc-600">
            {data.trackedDayCount === 0
              ? "Add an activity or adjust a routine to start building your history."
              : `${data.trackedDayCount} days in the last 12 weeks have saved activity or routine-adjustment entries. Unlogged days remain uncounted; partial weeks are not scaled.`}
          </p>
        </section>
      <section className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400">Your recent activity</p>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-zinc-900">Small choices, adding up</h2>
          </div>
          <Link href="/dashboard/check-in" className="text-sm font-semibold text-emerald-700 transition hover:text-emerald-900">
            Add an activity <span aria-hidden="true">→</span>
          </Link>
        </div>
        {data.recentLogs.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-zinc-50 px-5 py-8 text-center">
            <p className="text-sm font-medium text-zinc-800">Your activity history starts here</p>
            <p className="mt-1 text-sm text-zinc-500">Add an activity or create a routine to begin tracking.</p>
            <Link href="/dashboard/check-in" className="mt-4 inline-flex text-sm font-semibold text-emerald-700 hover:text-emerald-900">
              Get started <MoveRight size={15} className="ml-2" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-zinc-100">
            {data.recentLogs.map((log, index) => {
              const color = categoryColors[log.category] ?? { bar: "bg-zinc-400", text: "text-zinc-600" };
              return (
                <li key={`${log.log_date}-${log.category}-${index}`} className="flex items-center justify-between gap-4 py-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${color.bar}`} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-zinc-800">{log.label}</p>
                      <p className="mt-0.5 text-xs text-zinc-400">{categoryLabel[log.category] ?? log.category} <span className="px-1">·</span> {log.log_date}</p>
                    </div>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-zinc-700">{formatNumber(Number(log.emissions_kg_co2e), 2)} <span className="text-xs font-normal text-zinc-400">kg CO₂e</span></p>
                </li>
              );
            })}
          </ul>
        )}
      </section>
        </section>
      </div>
    </main>
  );
}
