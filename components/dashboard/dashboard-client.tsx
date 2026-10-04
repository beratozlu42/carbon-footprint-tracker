import type { ReactNode } from "react";
import { DashboardHeader, DashboardStats, CategoryBreakdown, RecentActivity, ThesisNextSteps } from "./index";
import type { DashboardProps } from "./types";
import Link from "next/link";

export default function DashboardClient(props: DashboardProps & { children?: ReactNode }) {
  const { displayName, avatarUrl, yearlyGoalKgCo2e, monthTotalKgCo2e, assessmentTotalKgCo2e, assessmentDate, byCategory, assessmentByCategory, recentLogs, wizardCompleted } = props;

  return (
    <div className="min-h-screen bg-zinc-50">
      <DashboardHeader user={props.user} displayName={displayName} avatarUrl={avatarUrl} />

      <main className="mx-auto max-w-6xl px-6 py-8">
        <Link href="/">
          ← Back home
        </Link>
        {wizardCompleted ? (
          <>
            {props.children}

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

            <ThesisNextSteps />
          </>
        ) : (
          <section className="mx-auto max-w-3xl py-16 sm:py-24">
            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
              Welcome to your dashboard!
            </p>
            <h1 className="mt-4 text-3xl font-bold tracking-tight text-zinc-900 sm:text-4xl">
              Let's calculate your starting footprint, {displayName}.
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
    </div>
  );
}
