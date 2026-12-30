import { ArrowRight, ChartNoAxesCombined, ClipboardList, Leaf } from "lucide-react";

const STEPS = [
  {
    number: "01",
    title: "Set your starting point",
    description:
      "Answer a few simple questions about your usual habits to get your first footprint estimate.",
    icon: ClipboardList,
  },
  {
    number: "02",
    title: "Check in when you like",
    description:
      "Log the things you do day to day. Quick updates make it easy to keep your estimate current.",
    icon: Leaf,
  },
  {
    number: "03",
    title: "See how you’re doing",
    description:
      "Explore your progress over time and discover which small changes are making a difference.",
    icon: ChartNoAxesCombined,
  },
];

export default function HowItWorksSection() {
  return (
    <section className="mx-auto max-w-6xl space-y-8 px-4 py-14 sm:space-y-10 sm:px-6 sm:py-20">
      <div className="mb-8 max-w-3xl sm:mb-10">
        <p className="text-sm font-semibold uppercase tracking-widest text-emerald-600">
          How it works
        </p>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900 md:text-4xl">
          A few quick check-ins is all it takes
        </h2>
        <p className="mt-4 text-base leading-relaxed text-zinc-600 sm:text-lg">
          Carbon Footprint Tracker is designed to be simple and easy to use. You can get started in just a few minutes, and it only takes a few seconds to log your habits each day.
        </p>
      </div>
      <div className="overflow-hidden rounded-3xl bg-emerald-600 px-5 py-8 text-white sm:px-7 sm:py-10 md:px-12 md:py-14">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-100">
            No complicated setup
          </p>
          <h2 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl md:text-4xl">
            Getting started is as easy as 1, 2, 3.
          </h2>
          <p className="mt-4 leading-relaxed text-emerald-100/90 md:text-lg">
            A few quick check-ins are all it takes to turn everyday habits into a
            clearer picture of your footprint.
          </p>
        </div>

        <div className="relative mt-8 grid gap-8 sm:mt-12 md:grid-cols-3 md:gap-6">
          <div
            aria-hidden="true"
            className="absolute w-full top-7 hidden border-t border-dashed border-emerald-900 md:block"
          />
          {STEPS.map(({ number, title, description, icon: Icon }) => (
            <article key={number} className="relative">
              <div className="flex items-center gap-4 md:block">
                <div className="relative flex size-14 shrink-0 items-center justify-center rounded-2xl border border-emerald-700 bg-emerald-900 text-emerald-200">
                  <Icon size={24} aria-hidden="true" />
                  <span className="absolute -right-2 -top-2 flex size-6 items-center justify-center rounded-full bg-lime-300 text-xs font-bold text-emerald-950">
                    {number.slice(1)}
                  </span>
                </div>
                <p className="text-xs font-semibold tracking-[0.16em] text-emerald-300 md:mt-5">
                  STEP {number}
                </p>
              </div>
              <h3 className="mt-4 text-lg font-semibold tracking-tight sm:mt-5 sm:text-xl md:text-2xl">
                {title}
              </h3>
              <p className="mt-3 max-w-sm leading-relaxed text-emerald-100/75">
                {description}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
