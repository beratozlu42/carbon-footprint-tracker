"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, ChartNoAxesCombined, House, LayoutDashboard, ListChecks, Repeat2, UserRound, Zap } from "lucide-react";

const navigationItems = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/dashboard/stats", label: "Progress", icon: ChartNoAxesCombined },
  { href: "/dashboard/check-in", label: "Activities", icon: ListChecks },
  { href: "/dashboard/energy", label: "Home Energy", icon: Zap },
  { href: "/dashboard/habits", label: "Habits", icon: Repeat2 },
  { href: "/dashboard/profile", label: "Profile", icon: UserRound },
];

export default function DashboardSidebar({
  wizardCompleted,
}: {
  wizardCompleted: boolean;
}) {
  const pathname = usePathname();
  const visibleNavigationItems = wizardCompleted ? navigationItems : navigationItems.slice(0, 1);

  const renderNavigation = (mobile = false) => visibleNavigationItems.map(({ href, label, icon: Icon }) => {
    const isActive = href === "/dashboard"
      ? pathname === href
      : pathname === href || pathname.startsWith(`${href}/`);

    return (
      <Link
        key={href}
        href={href}
        aria-current={isActive ? "page" : undefined}
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
          isActive
            ? "bg-emerald-50 text-emerald-800"
            : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
        } ${mobile ? "shrink-0" : "w-full"}`}
      >
        <Icon aria-hidden="true" size={18} strokeWidth={1.8} />
        <span>{label}</span>
      </Link>
    );
  });

  return (
    <>
      <aside className="fixed left-0 top-[4.5rem] z-20 hidden h-[calc(100vh-4.5rem)] w-60 border-r border-zinc-200 bg-white lg:flex lg:flex-col">
        <div className="px-4 py-6">
          <p className="px-3 text-xs font-semibold uppercase tracking-wider text-zinc-400">Workspace</p>
          <nav aria-label="Dashboard" className="mt-4 space-y-1">
            {renderNavigation()}
          </nav>
        </div>
        <div className="mt-auto border-t border-zinc-100 p-4">
          <Link
            href="/"
            className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <House aria-hidden="true" size={18} strokeWidth={1.8} />
            <span>Back to home</span>
            <ArrowUpRight aria-hidden="true" className="ml-auto" size={15} />
          </Link>
        </div>
      </aside>

      <nav aria-label="Dashboard" className="border-b border-zinc-200 bg-white px-4 py-2 lg:hidden">
        <div className="flex gap-1 overflow-x-auto">
          {renderNavigation(true)}
          <Link
            href="/"
            className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-900"
          >
            <House aria-hidden="true" size={18} strokeWidth={1.8} />
            <span>Home</span>
          </Link>
        </div>
      </nav>
    </>
  );
}