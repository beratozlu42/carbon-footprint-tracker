type Props = {
  title: string;
  description: string;
  icon: string;
};

export default function FeatureCard({ title, description, icon }: Props) {
  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 hover:shadow-sm transition">
      <div className="text-3xl mb-4">{icon}</div>
      <h3 className="font-semibold text-zinc-900">{title}</h3>
      <p className="mt-2 text-sm text-zinc-600 leading-relaxed">{description}</p>
    </div>
  );
}
