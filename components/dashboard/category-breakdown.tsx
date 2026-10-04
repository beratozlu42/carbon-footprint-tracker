import { categoryColor, categoryLabel } from "./constants";
import EmptyState from "./empty-state";
import type { CategoryMap } from "./types";

export default function CategoryBreakdown({
  byCategory,
  assessmentByCategory,
}: {
  byCategory: CategoryMap;
  assessmentByCategory: CategoryMap;
}) {
  const hasActivity = Object.keys(byCategory).length > 0;
  const categories = hasActivity ? byCategory : assessmentByCategory;
  const isAssessment = !hasActivity && Object.keys(assessmentByCategory).length > 0;
  const totalEmissions = Object.values(categories).reduce((total, value) => total + value, 0);
  const categoryEntries = Object.entries(categories).sort((a, b) => b[1] - a[1]);

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-5">
      <h2 className="text-sm font-semibold text-zinc-900 mb-4">
        {isAssessment ? "Initial footprint by category" : "This month by category"}
      </h2>
      {categoryEntries.length === 0 ? (
        <EmptyState text="No assessment or activity yet. Add your first activity to see a breakdown." />
      ) : (
        <ul className="space-y-3">
          {categoryEntries.map(([key, value]) => {
            const pct = totalEmissions > 0 ? Math.round((value / totalEmissions) * 100) : 0;
            const color = categoryColor[key] ?? "bg-zinc-400";
            return (
              <li key={key}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="flex items-center gap-2 text-zinc-700">
                    <span className={`inline-block h-2.5 w-2.5 rounded-full ${color}`} />
                    {categoryLabel[key] ?? key}
                  </span>
                  <span className="text-zinc-600 tabular-nums">{Number(value).toFixed(1)} kg · {pct}%</span>
                </div>
                <div className="h-2 bg-zinc-100 rounded-full overflow-hidden">
                  <div className={`h-full ${color} rounded-full`} style={{ width: `${pct}%` }} />
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}