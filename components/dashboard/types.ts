export type CategoryMap = Record<string, number>;

export type ActivityRow = {
  log_date: string;
  category: string;
  emissions_kg_co2e: number;
  label: string;
};

export type DashboardProps = {
  user: { id: string; email: string };
  displayName: string | null;
  avatarUrl: string | null;
  yearlyGoalKgCo2e: number | null;
  monthTotalKgCo2e: number;
  assessmentTotalKgCo2e: number | null;
  assessmentDate: string | null;
  byCategory: CategoryMap;
  assessmentByCategory: CategoryMap;
  recentLogs: ActivityRow[];
  wizardCompleted: boolean;
};