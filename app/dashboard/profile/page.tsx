import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Profile — Dashboard",
};

export default async function DashboardProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/dashboard/profile");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, display_name, country, city, yearly_goal_kg_co2e, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const initialFullName =
    profile?.full_name ??
    profile?.display_name ??
    user.user_metadata?.full_name ??
    user.email?.split("@")[0] ??
    "";

  return (
    <main className="min-w-0 animation-fade-in">
      <ProfileForm
        initialFullName={initialFullName}
        email={user.email ?? ""}
        userId={user.id}
        country={profile?.country ?? ""}
        city={profile?.city ?? ""}
        yearlyGoalKgCo2e={profile?.yearly_goal_kg_co2e?.toString() ?? ""}
        avatarUrl={profile?.avatar_url ?? ""}
      />
    </main>
  );
}