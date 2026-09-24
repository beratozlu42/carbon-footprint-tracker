import { categoryColor, categoryLabel } from "./constants";
import EmptyState from "./empty-state";
import type { ActivityRow } from "./types";

export default function RecentActivity({ recentLogs }: { recentLogs: ActivityRow[] }) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900 mb-4">Recent activity</h2>
      {recentLogs.length === 0 ? (
        <EmptyState text="You have no activity logs. Start by recording your commute or meal." />
      ) : (
        <ul className="divide-y divide-zinc-100">
          {recentLogs.map((log, index) => (
            <li key={`${log.log_date}-${log.category}-${index}`} className="py-3 flex items-center justify-between text-sm">
              <div className="flex items-center gap-3">
                <span className={`inline-block h-2.5 w-2.5 rounded-full ${categoryColor[log.category] ?? "bg-zinc-400"}`} />
                <div>
                  <p className="font-medium text-zinc-900">{log.label}</p>
                  <p className="text-xs text-zinc-500">{categoryLabel[log.category] ?? log.category} · {log.log_date}</p>
                </div>
              </div>
              <p className="font-semibold tabular-nums text-zinc-800">{Number(log.emissions_kg_co2e).toFixed(2)} kg</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}