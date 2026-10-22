export default function DashboardLoading() {
  return (
    <main
      aria-label="Loading dashboard"
      aria-busy="true"
      className="min-w-0 space-y-8 px-4 py-6 sm:px-6 lg:px-8 lg:py-12"
    >
      <div className="animate-pulse space-y-3">
        <div className="h-8 w-64 max-w-full rounded bg-zinc-200" />
        <div className="h-4 w-96 max-w-full rounded bg-zinc-100" />
      </div>
      <div className="grid mb-4 gap-6 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className="h-32 animate-pulse rounded-lg border border-zinc-200 bg-white p-5">
            <div className="h-4 w-28 rounded bg-zinc-100" />
            <div className="mt-6 h-8 w-36 rounded bg-zinc-200" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        {Array.from({ length: 2 }, (_, index) => (
          <div key={index} className="h-72 animate-pulse rounded-lg border border-zinc-200 bg-white p-5">
            <div className="h-5 w-40 rounded bg-zinc-100" />
            <div className="mt-8 space-y-4">
              {Array.from({ length: 4 }, (_, row) => (
                <div key={row} className="h-8 rounded bg-zinc-100" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </main>
  );
}
