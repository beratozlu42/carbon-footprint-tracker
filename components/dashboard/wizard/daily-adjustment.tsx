import type { DailyAdjustment } from "./types";

type Props = {
  adjustments?: DailyAdjustment[];
};

export default function DailyAdjustment({ adjustments = [] }: Props) {
  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
      <h2 className="text-xl font-semibold text-zinc-900">Daily adjustment</h2>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        Less, same, or more activity inputs will be added here after the wizard.
      </p>
      <p className="mt-4 text-xs text-zinc-500">{adjustments.length} adjustments recorded.</p>
    </section>
  );
}
