import type { ReactNode } from "react";
import { DashboardHeader, DashboardStats, CategoryBreakdown, RecentActivity, ThesisNextSteps } from "./index";
import type { DashboardProps } from "./types";

export default function DashboardClient(props: DashboardProps & { children?: ReactNode }) {
  const { displayName, avatarUrl, yearlyGoalKgCo2e, monthTotalKgCo2e, byCategory, recentLogs } = props;

  return (
    <div className="min-h-screen bg-zinc-50">
      <DashboardHeader user={props.user} displayName={displayName} avatarUrl={avatarUrl} />

      <main className="mx-auto max-w-6xl px-6 py-8">
        {props.children}

        <DashboardStats
          monthTotalKgCo2e={monthTotalKgCo2e}
          yearlyGoalKgCo2e={yearlyGoalKgCo2e}
          categoryCount={Object.keys(byCategory).length}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CategoryBreakdown byCategory={byCategory} />
          <RecentActivity recentLogs={recentLogs} />
        </div>

        <ThesisNextSteps />
      </main>
    </div>
  );
}
