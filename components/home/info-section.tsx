import InfoCard from "./info-card";

const FEATURES: Array<{ title: string; description: string; icon: string }> = [
  {
    title: "Every choice counts",
    description:
      "The way we travel, eat, use energy, and consume resources all contribute to our personal carbon footprint.",
    icon: "🌍",
  },
  {
    title: "Understand your impact",
    description:
      "See where your emissions come from and understand which everyday activities have the biggest impact on your footprint.",
    icon: "📊",
  },
  {
    title: "Turn awareness into action",
    description:
      "Once you understand your footprint, you can make more informed choices and gradually reduce your environmental impact.",
    icon: "🌱",
  },
];

export default function InfoSection() {
  return (  
    <section className="mx-auto max-w-6xl px-6 pb-24">
      <div className="overflow-hidden rounded-3xl border border-zinc-200 bg-white">
        <div className="p-8 md:p-12">
          <div className="max-w-3xl">
            <h1 className="text-3xl font-bold bg-gradient-to-r from-emerald-500 to-teal-600 bg-clip-text text-transparent">Why is it important?</h1>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-zinc-900 md:text-xl">
              Your everyday choices have an impact.
            </h2>

            <p className="mt-4 text-zinc-600">
              Climate change is a global challenge, but our individual
              actions are part of the bigger picture. The way we travel,
              eat, use energy, and consume resources all leave a footprint.
            </p>
          </div>

          <div className="my-10 grid gap-4 md:grid-cols-3">
            {FEATURES.map((feature) => (
              <InfoCard
                key={feature.title}
                title={feature.title}
                description={feature.description}
                icon={feature.icon}
              />
            ))}
          </div>

          <div className="rounded-2xl bg-zinc-600 p-7 md:p-8">
            <p className="text-sm font-medium uppercase tracking-widest text-zinc-200">
              It starts with you
            </p>

            <p className="mt-3 max-w-3xl text-xl font-medium leading-8 text-white md:text-2xl">
              Change does not have to start with everyone.
              <span className="text-emerald-400">
                {" "}
                It can start with one person — and that person can be you.
              </span>
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}