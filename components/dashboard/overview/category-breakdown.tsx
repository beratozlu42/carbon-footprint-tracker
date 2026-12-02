import { categoryColor, categoryLabel } from "../constants";
import EmptyState from "../empty-state";
import type { CategoryMap } from "../types";
import type { FocusCategory } from "@/lib/user-preferences";

export default function CategoryBreakdown({
  byCategory,
  assessmentByCategory,
  focusCategories,
}: {
  byCategory: CategoryMap;
  assessmentByCategory: CategoryMap;
  focusCategories: FocusCategory[];
}) {
  const hasActivity = Object.keys(byCategory).length > 0;
  const categories = { ...(hasActivity ? byCategory : assessmentByCategory) };
  for (const category of focusCategories) {
    categories[category] ??= 0;
  }
  const isAssessment = !hasActivity && Object.keys(assessmentByCategory).length > 0;
  const totalEmissions = Object.values(categories).reduce((total, value) => total + value, 0);
  const categoryEntries = Object.entries(categories).sort((a, b) => b[1] - a[1]);

  return (
    <div className="rounded-3xl border border-zinc-200/80 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="mb-5 text-base font-semibold tracking-tight text-zinc-900">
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
              <li key={key} className={focusCategories.some((category) => category === key) ? "rounded-lg bg-emerald-50 p-2" : ""}>
                <div className="flex items-center justify-between text-sm mb-1">
                  <span className="flex items-center gap-2 text-zinc-700">
                    <span className={`inline-block h-2.5 w-2.5 rounded-full ${color}`} />
                    {categoryLabel[key] ?? key}
                    {focusCategories.some((category) => category === key) && (
                      <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                        Your focus
                      </span>
                    )}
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