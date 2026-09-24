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
  byCategory: CategoryMap;
  recentLogs: ActivityRow[];
};