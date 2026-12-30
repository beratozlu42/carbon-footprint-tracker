import Link from "next/link";
import logo from "../../public/logo/logo.png";

export type GlobalUser = {
  id?: string;
  email?: string | null;
} | null;

type Props = {
  user: GlobalUser;
};

export default function Navbar({ user }: Props) {
  return (
    <header className="border-b border-zinc-200 bg-white sticky top-0 z-40">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <img src={logo.src} className="h-16 w-16 sm:h-24 sm:w-24" alt="Carbon Footprint Tracker" />
        </Link>
        <nav className="flex items-center gap-1 sm:gap-2">
          <Link
            href="/calculator"
            className="rounded-lg px-2 py-1.5 text-xs text-zinc-700 transition hover:bg-zinc-100 sm:px-3 sm:text-sm"
          >
            Calculator
          </Link>
          {user ? (
            <Link
              href="/dashboard"
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-emerald-700 sm:px-4 sm:text-sm"
            >
              Dashboard
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="rounded-lg px-2 py-1.5 text-xs text-zinc-700 transition hover:bg-zinc-100 sm:px-3 sm:text-sm"
              >
                Sign in
              </Link>
              <Link
                href="/login"
                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white shadow-sm transition hover:bg-emerald-700 sm:px-4 sm:text-sm"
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
