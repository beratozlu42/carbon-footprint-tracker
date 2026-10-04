type Props = {
  monthTotalKgCo2e: number;
  yearlyGoalKgCo2e: number | null;
  categoryCount: number;
  assessmentTotalKgCo2e: number | null;
  assessmentDate: string | null;
};

export default function DashboardStats({
  monthTotalKgCo2e,
  yearlyGoalKgCo2e,
  categoryCount,
  assessmentTotalKgCo2e,
  assessmentDate,
}: Props) {
  const goalPct =
    yearlyGoalKgCo2e && yearlyGoalKgCo2e > 0
      ? Math.min(100, Math.round((monthTotalKgCo2e / (yearlyGoalKgCo2e / 12)) * 100))
      : null;

  return (
    <section className="grid grid-cols-1 gap-4 mb-8 md:grid-cols-2 xl:grid-cols-4">
      <Card title="This month" value={`${monthTotalKgCo2e.toFixed(1)} kg CO₂e`} hint="Total estimated emissions" tone="emerald" />
      <Card
        title="Initial footprint"
        value={assessmentTotalKgCo2e === null ? "Not set" : `${assessmentTotalKgCo2e.toFixed(1)} kg CO₂e`}
        hint={assessmentDate ? `Assessment date: ${assessmentDate}` : "Complete the footprint wizard"}
        tone="teal"
      />
      <Card
        title="Monthly goal"
        value={yearlyGoalKgCo2e ? `${(yearlyGoalKgCo2e / 12).toFixed(0)} kg / month` : "Not set yet"}
        hint={goalPct !== null ? `${goalPct}% of this month’s goal` : "Add a goal in your profile"}
        tone="sky"
      />
      <Card title="Categories tracked" value={`${categoryCount}`} hint="with at least one log this month" tone="amber" />
    </section>
  );
}

function Card({ title, value, hint, tone }: { title: string; value: string; hint: string; tone: "emerald" | "sky" | "amber" | "teal" }) {
  const tones = {
    emerald: "from-emerald-500/10 to-emerald-500/0 text-emerald-700",
    sky: "from-sky-500/10 to-sky-500/0 text-sky-700",
    amber: "from-amber-500/10 to-amber-500/0 text-amber-700",
    teal: "from-teal-500/10 to-teal-500/0 text-teal-700",
  } as const;

  return (
    <div className={`rounded-2xl p-5 border border-zinc-200 bg-white bg-gradient-to-br ${tones[tone]}`}>
      <p className="text-xs font-medium uppercase tracking-wide opacity-80">{title}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-zinc-900">{value}</p>
      <p className="mt-1 text-xs opacity-80">{hint}</p>
    </div>
  );
}