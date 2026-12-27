import Link from "next/link";
import {
  ArrowUpRight,
  ChartNoAxesCombined,
  Leaf,
  ListChecks,
  Target,
} from "lucide-react";

type Props = {
  monthTotalKgCo2e: number;
  yearlyGoalKgCo2e: number | null;
  categoryCount: number;
  assessmentTotalKgCo2e: number | null;
  assessmentDate: string | null;
};

const formatNumber = (value: number) =>
  new Intl.NumberFormat("en", { maximumFractionDigits: 1 }).format(value);

export default function DashboardStats({
  monthTotalKgCo2e,
  yearlyGoalKgCo2e,
  categoryCount,
  assessmentTotalKgCo2e,
  assessmentDate,
}: Props) {
  const monthlyGoalKgCo2e =
    yearlyGoalKgCo2e !== null && yearlyGoalKgCo2e > 0
      ? yearlyGoalKgCo2e / 12
      : null;
  const goalPercentage =
    monthlyGoalKgCo2e !== null
      ? Math.round((monthTotalKgCo2e / monthlyGoalKgCo2e) * 100)
      : null;
  const progressWidth = Math.min(100, Math.max(0, goalPercentage ?? 0));
  const differencePercentage =
    monthlyGoalKgCo2e !== null
      ? Math.round(
          (Math.abs(monthTotalKgCo2e - monthlyGoalKgCo2e) /
            monthlyGoalKgCo2e) *
            100,
        )
      : null;
  const goalStatus =
    goalPercentage === null
      ? null
      : monthTotalKgCo2e < monthlyGoalKgCo2e!
        ? `${differencePercentage}% less than target`
        : monthTotalKgCo2e === monthlyGoalKgCo2e
          ? "At target"
          : `${differencePercentage}% over target`;

  return (
    <section
      aria-label="Dashboard statistics"
      className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-5"
    >
      <article className="relative flex min-h-56 flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-950 via-emerald-800 to-teal-700 p-6 text-white shadow-lg shadow-emerald-950/10 sm:p-7 2xl:col-span-2">
        <div
          aria-hidden="true"
          className="absolute -right-14 -top-20 size-64 rounded-full border border-white/10 bg-white/5"
        />
        <div className="relative flex items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-2xl bg-white/10 text-emerald-100">
            <Leaf size={21} aria-hidden="true" />
          </span>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-100/80">
              Your activity
            </p>
            <h2 className="mt-1 text-sm font-medium text-white">This month</h2>
          </div>
        </div>

        <div className="relative mt-7">
          <p className="font-semibold leading-none tracking-tight tabular-nums">
            <span className="text-4xl sm:text-5xl">{formatNumber(monthTotalKgCo2e)}</span>
            <span className="ml-2 text-sm font-medium text-emerald-100">kg CO₂e</span>
          </p>
          <p className="mt-3 text-sm text-emerald-50/80">
            From activities you&apos;ve saved. Routine forecasts are not included.
          </p>
        </div>

        <div className="relative mt-6 flex items-center justify-between gap-3 border-t border-white/15 pt-4">
          <Link
            href="/dashboard/stats"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-white transition hover:text-emerald-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
          >
            View progress <ArrowUpRight size={16} aria-hidden="true" />
          </Link>
          <span className="text-right text-xs text-emerald-100/80">
            Logged estimates
          </span>
        </div>
      </article>

      <article className="flex min-h-56 flex-col rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <Target size={19} aria-hidden="true" />
          </span>
          <h2 className="text-sm font-semibold text-zinc-800">Monthly target</h2>
        </div>

        {monthlyGoalKgCo2e !== null && goalPercentage !== null ? (
          <>
            <p className="mt-6 font-semibold leading-none tracking-tight text-zinc-900 tabular-nums">
              <span className="text-3xl">{formatNumber(monthlyGoalKgCo2e)}</span>
              <span className="ml-2 text-sm font-medium text-zinc-500">kg CO₂e</span>
            </p>
            <p className="mt-2 text-xs text-zinc-500">per month</p>
            <div className="mt-auto pt-5">
              <div className="mb-2 flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-zinc-600">Monthly emissions</span>
                <span className="font-semibold tabular-nums text-zinc-800">
                  {goalStatus}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Monthly emissions compared with target"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressWidth}
                className="h-2 overflow-hidden rounded-full bg-zinc-100"
              >
                <div
                  className={`h-full rounded-full transition-[width] ${
                    goalPercentage >= 100 ? "bg-amber-500" : "bg-emerald-600"
                  }`}
                  style={{ width: `${progressWidth}%` }}
                />
              </div>
              <p className="mt-2 text-xs text-zinc-500">
                {formatNumber(monthTotalKgCo2e)} kg logged this month
              </p>
            </div>
          </>
        ) : (
          <div className="mt-auto pt-5">
            <p className="text-lg font-semibold text-zinc-900">No target set</p>
            <p className="mt-1 text-sm leading-5 text-zinc-500">
              Set a monthly goal to track how you&apos;re doing.
            </p>
            <Link
              href="/dashboard/profile"
              className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-emerald-700 hover:text-emerald-900"
            >
              Set a goal <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
          </div>
        )}
      </article>

      <article className="flex min-h-56 flex-col rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <ListChecks size={19} aria-hidden="true" />
          </span>
          <h2 className="text-sm font-semibold text-zinc-800">Categories tracked</h2>
        </div>
        <p className="mt-6 text-4xl font-semibold leading-none tracking-tight text-zinc-900 tabular-nums">
          {categoryCount}
        </p>
        <p className="mt-auto pt-5 text-sm leading-5 text-zinc-500">
          {categoryCount === 1 ? "category has" : "categories have"} saved activity this month.
        </p>
      </article>

      <article className="flex min-h-56 flex-col rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-violet-50 text-violet-700">
            <ChartNoAxesCombined size={19} aria-hidden="true" />
          </span>
          <h2 className="text-sm font-semibold text-zinc-800">Weekly baseline</h2>
        </div>
        <p className="mt-6 font-semibold leading-none tracking-tight text-zinc-900 tabular-nums">
          {assessmentTotalKgCo2e === null ? (
            <span className="text-2xl">Not set</span>
          ) : (
            <>
              <span className="text-3xl">{formatNumber(assessmentTotalKgCo2e)}</span>
              <span className="ml-2 text-sm font-medium text-zinc-500">kg CO₂e / week</span>
            </>
          )}
        </p>
        <p className="mt-auto pt-5 text-sm leading-5 text-zinc-500">
          {assessmentDate ? `Assessed ${assessmentDate}` : "Your initial estimate"}
        </p>
      </article>
    </section>
  );
}
