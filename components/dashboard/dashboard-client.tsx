import { DashboardStats, CategoryBreakdown, RecentActivity } from "./index";
import type { DashboardProps } from "./types";
import Link from "next/link";

export default function DashboardClient(props: DashboardProps) {
  const { displayName, yearlyGoalKgCo2e, monthTotalKgCo2e, assessmentTotalKgCo2e, assessmentDate, byCategory, assessmentByCategory, recentLogs, wizardCompleted, focusCategories } = props;

  return (
    <main className="min-w-0 space-y-10 px-4 py-6 sm:px-6 lg:px-8 lg:py-12 animation-fade-in">
      {wizardCompleted ? (
        <div className="space-y-6 lg:space-y-10">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">Overview</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
              Welcome back, {displayName ?? "there"}!
            </h1>
          </div>

          <div className="w-full m-auto mb-6 flex flex-wrap items-center gap-3">
            <Link
              href="/dashboard/check-in"
              className="inline-flex rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800"
            >
              Add or edit today’s activities
            </Link>
          </div>

          {/** Dashboard stats including monthly total, yearly goal, category count, and assessment details */}
          <DashboardStats
            monthTotalKgCo2e={monthTotalKgCo2e}
            yearlyGoalKgCo2e={yearlyGoalKgCo2e}
            categoryCount={Object.keys(byCategory).length}
            assessmentTotalKgCo2e={assessmentTotalKgCo2e}
            assessmentDate={assessmentDate}
            assessmentByCategory={assessmentByCategory}
          />  

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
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
