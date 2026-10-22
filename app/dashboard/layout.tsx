import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import DashboardHeader from "@/components/dashboard/dashboard-header";
import DashboardSidebar from "@/components/dashboard/dashboard-sidebar";
import { createClient } from "@/lib/supabase/server";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  return (
    <div className="animation-fade-in min-h-screen bg-zinc-50 pt-[4.5rem]">
      <DashboardHeader
        user={{ id: user.id, email: user.email ?? "" }}
        displayName={profile?.display_name ?? user.email?.split("@")[0] ?? "you"}
        avatarUrl={profile?.avatar_url ?? null}
      />
      <div className="min-h-[calc(100vh-4.5rem)]">
        <DashboardSidebar />
        <div className="min-w-0 lg:ml-60">{children}</div>
      </div>
    </div>
  );
}