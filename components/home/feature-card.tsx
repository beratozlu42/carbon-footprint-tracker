type Props = {
  title: string;
  description: string;
  icon: string;
};

export default function FeatureCard({ title, description, icon }: Props) {
  return (
    <div className="flex min-h-32 flex-col justify-center rounded-2xl border border-zinc-200 bg-white p-8 shadow-lg md:min-h-32 md:p-10">
      <div className="flex items-center gap-6">
        <div className="text-5xl" aria-hidden="true">{icon}</div>
        <h3 className="text-2xl font-semibold tracking-tight text-zinc-900 md:text-3xl">{title}</h3>
      </div>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-zinc-600 md:text-lg">{description}</p>
    </div>
  );
}
