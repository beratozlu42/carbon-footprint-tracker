import type { HomeUser } from "./types";

type Props = {
  user: HomeUser;
};

export default function ThesisFoundation({ user }: Props) {
  return (
    <section className="mx-auto max-w-6xl px-6 pb-24">
      <div className="rounded-3xl border border-zinc-200 bg-white p-8 md:p-12 grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold tracking-tight text-zinc-900">
            A thesis-friendly foundation ready for experimentation.
          </h2>
          <p className="mt-4 text-zinc-600">
            Supabase handles auth and Postgres. The calculation engine stays simple and reproducible.
            Plug in your own AI-assisted entry — food photos, natural language, or smart recommendations —
            without touching the core carbon math.
          </p>
          <ul className="mt-6 space-y-2 text-sm text-zinc-700">
            <li>✅ 5 activity categories with seeded emission factors</li>
            <li>✅ Recurring habits, quick-adjust, and manual detailed entry</li>
            <li>✅ Row-level security — users only ever see their own data</li>
            <li>✅ Ready for the AI layers described in the spec</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-zinc-50 p-5 text-sm font-mono text-left">
          <div className="text-zinc-500 mb-2">{"// core calculation"}</div>
          <div>
            <span className="text-violet-600">emissions_kg_co2e</span>
            <span className="text-zinc-500"> = </span>
            <span className="text-sky-600">activity.amount</span>
            <span className="text-zinc-500"> × </span>
            <span className="text-emerald-600">factor.kg_co2e_per_unit</span>
          </div>
          <div className="mt-5 text-zinc-500 mb-2">{"// current user session"}</div>
          <pre className="text-xs text-zinc-700 whitespace-pre-wrap">
{`{
  signedIn: ${user ? "true" : "false"},
  email: ${JSON.stringify(user?.email ?? null)}
}`}
          </pre>
        </div>
      </div>
    </section>
  );
}
