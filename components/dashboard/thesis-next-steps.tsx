export default function ThesisNextSteps() {
  return (
    <section className="mt-10 rounded-2xl border border-dashed border-emerald-300 bg-emerald-50/60 p-6">
      <h3 className="font-semibold text-emerald-900 mb-1">Next steps for your thesis implementation</h3>
      <ul className="list-disc pl-5 text-sm text-emerald-800/90 space-y-1">
        <li>Run the migration <code className="font-mono text-xs">supabase/migrations/00001_initial_schema.sql</code> in your Supabase SQL editor</li>
        <li>Enable providers on <em>Authentication → Providers</em> (Email, Google, GitHub, Apple — whichever you need)</li>
        <li>Add <code>{"<origin>"}/auth/callback</code> to the Supabase URL allowlist and redirect URLs</li>
        <li>Build the activity input forms, quick-adjust UX, and recommendation engine on top of this auth foundation.</li>
      </ul>
    </section>
  );
}