type Props = {
  title: string;
  description: string;
  icon: string;
};

export default function FeatureCard({ title, description, icon }: Props) {
  return (
    <div className="flex min-h-32 flex-col justify-center rounded-2xl border border-zinc-200 bg-white p-5 shadow-lg sm:p-8 md:min-h-32 md:p-10">
      <div className="flex items-center gap-4 sm:gap-6">
        <div className="shrink-0 text-4xl sm:text-5xl" aria-hidden="true">{icon}</div>
        <h3 className="text-xl font-semibold tracking-tight text-zinc-900 sm:text-2xl md:text-3xl">{title}</h3>
      </div>
      <p className="mt-4 max-w-xl text-sm leading-relaxed text-zinc-600 sm:text-base md:text-lg">{description}</p>
    </div>
  );
}
