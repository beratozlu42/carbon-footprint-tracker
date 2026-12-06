import { DashboardStats, CategoryBreakdown, RecentActivity } from "./index";
import type { DashboardProps } from "./types";
import Link from "next/link";
import { Plus } from "lucide-react";

export default function DashboardClient(props: DashboardProps) {
  const { displayName, yearlyGoalKgCo2e, monthTotalKgCo2e, assessmentTotalKgCo2e, assessmentDate, byCategory, assessmentByCategory, recentLogs, wizardCompleted, focusCategories } = props;

  return (
    <main className="min-w-0 px-4 py-6 animation-fade-in sm:px-6 lg:px-8 lg:py-10">
      {wizardCompleted ? (
        <div className="space-y-8">
          <div className="flex flex-col gap-5 rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
                Your overview
              </p>
              <h1 className="mt-2 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
                Welcome back, {displayName ?? "there"}
              </h1>
              <p className="mt-2 text-sm leading-6 text-zinc-500">
                A clear look at your footprint and the activities you&apos;ve logged.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/dashboard/energy"
                className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-emerald-700 px-5 py-3 text-sm font-semibold text-emerald-800 shadow-sm transition hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                Update Home Energy
              </Link>
              <Link
                href="/dashboard/check-in"
                className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              >
                <Plus size={18} aria-hidden="true" />
                Log an activity
              </Link>
            </div>
          </div>

          <DashboardStats
            monthTotalKgCo2e={monthTotalKgCo2e}
            yearlyGoalKgCo2e={yearlyGoalKgCo2e}
            categoryCount={Object.keys(byCategory).length}
            assessmentTotalKgCo2e={assessmentTotalKgCo2e}
            assessmentDate={assessmentDate}
          />

          <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
            <CategoryBreakdown byCategory={byCategory} assessmentByCategory={assessmentByCategory} focusCategories={focusCategories} />
            <RecentActivity recentLogs={recentLogs} />
          </div>
        </div>
      ) : (
        <section className="mx-auto max-w-5xl py-16 sm:py-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
            Welcome to your dashboard!
          </p>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
            Let&apos;s calculate your starting footprint, {displayName}.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-8 text-zinc-600">
            Complete the one-time wizard to set your baseline. After that, add activities on any day you want to track.
          </p>
          <Link
            href="/dashboard/wizard"
            className="mt-8 inline-flex rounded-lg bg-emerald-600 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-700"
          >
            Start footprint calculation
          </Link>
        </section>
      )}
    </main>
  );
}
