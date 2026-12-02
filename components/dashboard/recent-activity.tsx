import { categoryColor, categoryLabel } from "./constants";
import EmptyState from "./empty-state";
import type { ActivityRow } from "./types";

export default function RecentActivity({ recentLogs }: { recentLogs: ActivityRow[] }) {
  return (
    <div className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-5 text-base font-semibold tracking-tight text-zinc-900">
        Recent activity
      </h2>
      {recentLogs.length === 0 ? (
        <EmptyState text="You have no activity logs. Start by recording your commute or meal." />
      ) : (
        <ul className="divide-y divide-zinc-100">
          {recentLogs.map((log, index) => (
            <li key={`${log.log_date}-${log.category}-${index}`} className="flex items-center justify-between gap-4 py-4 text-sm">
              <div className="flex min-w-0 items-center gap-3">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${categoryColor[log.category] ?? "bg-zinc-400"}`} />
                <div className="min-w-0">
                  <p className="truncate font-medium text-zinc-900">{log.label}</p>
                  <p className="text-xs text-zinc-500">{categoryLabel[log.category] ?? log.category} · {log.log_date}</p>
                </div>
              </div>
              <p className="shrink-0 font-semibold tabular-nums text-zinc-800">{Number(log.emissions_kg_co2e).toFixed(2)} kg</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}