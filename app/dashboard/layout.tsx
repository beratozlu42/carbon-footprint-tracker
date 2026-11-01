import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import DashboardSidebar from "@/components/dashboard/dashboard-sidebar";
import { getDashboardLayoutData } from "@/services/dashboard/dashboard-service";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const layoutData = await getDashboardLayoutData();
  if (!layoutData) {
    redirect("/login?next=/dashboard");
  }

  return (
    <div className="animation-fade-in min-h-screen bg-zinc-50 pt-[4.5rem]">
      <DashboardHeader
        user={layoutData.user}
        displayName={layoutData.displayName}
        avatarUrl={layoutData.avatarUrl}
      />
      <div className="min-h-[calc(100vh-4.5rem)]">
        <DashboardSidebar
          wizardCompleted={layoutData.wizardCompleted}
        />
        <div className="min-w-0 lg:ml-60">{children}</div>
      </div>
    </div>
  );
}