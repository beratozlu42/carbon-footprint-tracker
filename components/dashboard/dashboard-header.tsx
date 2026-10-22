"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/components/auth/auth-provider";

type Props = {
  user: { id: string; email: string };
  displayName: string | null;
  avatarUrl: string | null;
};

export default function DashboardHeader({ user, displayName, avatarUrl }: Props) {
  const { signOut, isLoading } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMenuOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsMenuOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMenuOpen]);

  return (
    <header className="fixed inset-x-0 top-0 z-30 h-[4.5rem] isolate border-b border-zinc-200 bg-white/90 backdrop-blur">
      <div className="px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-block h-8 w-8 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600" />
          <div>
            <p className="text-sm font-semibold text-zinc-900">Carbon Footprint Tracker</p>
            <p className="text-xs text-zinc-500">Your carbon dashboard</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm font-semibold text-zinc-900">Hi, {displayName ?? "there"}</p>
          <div ref={menuRef} className="relative">
            <button
              type="button"
              aria-label="Open account menu"
              aria-expanded={isMenuOpen}
              onClick={() => setIsMenuOpen((open) => !open)}
              className="h-9 w-9 rounded-full bg-zinc-200 overflow-hidden grid place-items-center ring-offset-2 hover:ring-2 hover:ring-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              {avatarUrl ? (
                <img src={avatarUrl} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-sm font-semibold text-zinc-600">
                  {(displayName ?? user.email ?? "?").slice(0, 1).toUpperCase()}
                </span>
              )}
            </button>

            {isMenuOpen && (
              <div className="absolute right-0 top-12 z-50 w-56 rounded-xl border border-zinc-200 bg-white p-2 shadow-lg">
                <div className="border-b border-zinc-100 px-3 pb-2">
                  <p className="truncate text-sm font-semibold text-zinc-900">{displayName ?? "Your account"}</p>
                  <p className="truncate text-xs text-zinc-500">{user.email}</p>
                </div>
                <Link
                  href="/dashboard/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="mt-2 block rounded-lg px-3 py-2 text-sm text-zinc-700 hover:bg-zinc-100"
                >
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={signOut}
                  disabled={isLoading}
                  className="mt-2 w-full rounded-lg px-3 py-2 text-left text-sm text-zinc-700 hover:bg-zinc-100 disabled:opacity-60"
                >
                  {isLoading ? "Signing out…" : "Sign out"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}