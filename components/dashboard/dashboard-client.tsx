import type { ReactNode } from "react";
import { DashboardStats, CategoryBreakdown, RecentActivity } from "./index";
import type { DashboardProps } from "./types";
import Link from "next/link";

export default function DashboardClient(props: DashboardProps & { children?: ReactNode }) {
  const { displayName, yearlyGoalKgCo2e, monthTotalKgCo2e, assessmentTotalKgCo2e, assessmentDate, byCategory, assessmentByCategory, recentLogs, wizardCompleted, hasWeeklyCheckIn, weeklyCheckInDue } = props;

  return (
    <main className="min-w-0 space-y-10 px-4 py-6 sm:px-6 lg:px-8 lg:py-12">
      {wizardCompleted ? (
        <div className="space-y-6 lg:space-y-10">
          {props.children}
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">Weekly check-in</p>
            <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
              Welcome back, {displayName ?? "there"}! {weeklyCheckInDue ? "It’s time for your weekly check-in." : "Here’s a summary of your recent activity."}
            </h1>
          </div>

          <div className="mb-6 flex flex-wrap items-center gap-3">
            {weeklyCheckInDue && (
              <Link
                href="/dashboard/check-in"
                className="inline-flex rounded-lg bg-emerald-700 px-5 py-3 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                What did you do this week?
              </Link>
            )}
            {hasWeeklyCheckIn && (
              <Link
                href="/dashboard/check-in?mode=edit"
                className="inline-flex rounded-lg border border-emerald-700 px-5 py-3 text-sm font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                {weeklyCheckInDue ? "Edit last check-in" : "Update this week’s check-in"}
              </Link>
            )}
            {!weeklyCheckInDue && (
              <p className="text-sm text-zinc-600">Your weekly check-in is complete.</p>
            )}
          </div>

          <DashboardStats
            monthTotalKgCo2e={monthTotalKgCo2e}
            yearlyGoalKgCo2e={yearlyGoalKgCo2e}
            categoryCount={Object.keys(byCategory).length}
            assessmentTotalKgCo2e={assessmentTotalKgCo2e}
            assessmentDate={assessmentDate}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <CategoryBreakdown byCategory={byCategory} assessmentByCategory={assessmentByCategory} />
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
            Complete the one-time wizard to set your baseline. After that, your dashboard will track your day-to-day activity.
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
