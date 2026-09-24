import FeatureCard from "./feature-card";

const FEATURES: Array<{ title: string; description: string; icon: string }> = [
  {
    title: "Low-effort tracking",
    description:
      "Define recurring habits once, then use quick Normal / Less / More controls instead of filling long forms every day.",
    icon: "⏱️",
  },
  {
    title: "Transparent calculations",
    description:
      "All estimates use published emission factors per category (transport, energy, food, travel, shopping). Audit the formula in a single line.",
    icon: "🧮",
  },
  {
    title: "Personalised recommendations",
    description:
      "Rule-based, optionally AI-augmented suggestions that reference your own history and achievable lifestyle swaps.",
    icon: "💡",
  },
];

export default function FeaturesSection() {
  return (
    <section id="features" className="mx-auto max-w-6xl px-6 py-20">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {FEATURES.map((f) => (
          <FeatureCard key={f.title} title={f.title} description={f.description} icon={f.icon} />
        ))}
      </div>
    </section>
  );
}
