export default function Loading() {
  return (
    <main className="grid min-h-[100vh] place-items-center bg-gradient-to-br from-emerald-50 via-white to-teal-50 px-6">
      <div className="flex flex-col items-center gap-4 text-center" role="status" aria-live="polite">
        <span className="h-10 w-10 animate-spin rounded-full border-4 border-emerald-200 border-t-emerald-600" />
        <p className="text-sm font-medium text-zinc-600">Loading...</p>
      </div>
    </main>
  );
}
