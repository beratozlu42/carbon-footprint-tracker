import Link from "next/link";

export type GlobalUser = {
  id?: string;
  email?: string | null;
} | null;

type Props = {
  user: GlobalUser;
};

export default function Navbar({ user }: Props) {
  return (
    <header className="border-b border-zinc-200 bg-white/80 backdrop-blur sticky top-0 z-40">
      <div className="mx-auto max-w-6xl px-6 py-4 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <span className="h-7 w-7 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600 shadow-sm" />
          <span className="font-semibold text-zinc-900 tracking-tight">
            Carbon Footprint Tracker
          </span>
        </Link>
        <nav className="flex items-center gap-2">
          <Link
            href="/calculator"
            className="text-sm px-3 py-1.5 rounded-lg text-zinc-700 hover:bg-zinc-100 transition"
          >
            Calculator
          </Link>
          {user ? (
            <Link
              href="/dashboard"
              className="text-sm px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm transition"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="text-sm px-3 py-1.5 rounded-lg text-zinc-700 hover:bg-zinc-100 transition"
              >
                Sign in
              </Link>
              <Link
                href="/login"
                className="text-sm px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium shadow-sm transition"
              >
                Get started
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
