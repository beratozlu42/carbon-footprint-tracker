export default function Footer() {
  return (
    <footer className="border-t border-zinc-200 bg-white">
      <div className="mx-auto max-w-6xl px-6 py-8 flex flex-col md:flex-row items-center justify-between text-xs text-zinc-500">
        <p>© {new Date().getFullYear()} Carbon Footprint Tracker — Bachelor thesis project.</p>
        <p className="mt-2 md:mt-0">Built with Next.js · Supabase · Postgres</p>
      </div>
    </footer>
  );
}
