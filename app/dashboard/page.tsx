import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import DashboardClient from "@/components/dashboard/dashboard-client";

export const metadata = {
  title: "Dashboard — Carbon Footprint Tracker",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  let profile: {
    display_name: string | null;
    avatar_url: string | null;
    yearly_goal_kg_co2e: number | null;
  } | null = null;
  try {
    const res = await supabase
      .from("profiles")
      .select("display_name, avatar_url, yearly_goal_kg_co2e")
      .eq("id", user.id)
      .maybeSingle();
    profile = res.data;
  } catch {
    profile = null;
  }

  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, "0");
  const lastDay = new Date(yyyy, today.getMonth() + 1, 0).getDate();
  const monthStart = `${yyyy}-${mm}-01`;
  const monthEnd = `${yyyy}-${mm}-${String(lastDay).padStart(2, "0")}`;

  let logs: Array<{
    log_date: string;
    category: string;
    emissions_kg_co2e: number;
    label: string;
  }> = [];
  try {
    const res = await supabase
      .from("activity_logs")
      .select("log_date, category, emissions_kg_co2e, label")
      .gte("log_date", monthStart)
      .lte("log_date", monthEnd)
      .order("log_date", { ascending: false })
      .limit(100);
    logs = (res.data ?? []) as typeof logs;
  } catch {
    logs = [];
  }

  const byCategory = new Map<string, number>();
  let monthTotal = 0;
  for (const row of logs) {
    monthTotal += Number(row.emissions_kg_co2e) || 0;
    byCategory.set(
      row.category,
      (byCategory.get(row.category) ?? 0) +
        (Number(row.emissions_kg_co2e) || 0),
    );
  }

  return (
    <DashboardClient
      user={{ id: user.id, email: user.email ?? "" }}
      displayName={
        profile?.display_name ?? user.email?.split("@")[0] ?? "you"
      }
      avatarUrl={profile?.avatar_url ?? null}
      yearlyGoalKgCo2e={profile?.yearly_goal_kg_co2e ?? null}
      monthTotalKgCo2e={Number(monthTotal.toFixed(2))}
      byCategory={Object.fromEntries(byCategory)}
      recentLogs={logs.slice(0, 8)}
    >
      <div className="flex items-center justify-between text-sm mb-4">
        <div />
        <Link
          href="/"
          className="text-emerald-600 hover:underline"
        >
          ← Back home
        </Link>
      </div>
    </DashboardClient>
  );
}
