import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/profile";
import { getDashboardProfileData } from "@/services/dashboard/profile-service";

export const metadata: Metadata = {
  title: "Profile — Dashboard",
};

export default async function DashboardProfilePage() {
  const profileData = await getDashboardProfileData();
  if (!profileData) {
    redirect("/login?next=/dashboard/profile");
  }
  if (!profileData.wizardCompleted) {
    redirect("/dashboard");
  }
  const { profile, user, initialFullName, preferences } = profileData;

  return (
    <main className="min-w-0 animation-fade-in">
      <ProfileForm
        initialFullName={initialFullName}
        email={user.email ?? ""}
        country={profile?.country ?? ""}
        city={profile?.city ?? ""}
        yearlyGoalKgCo2e={profile?.yearly_goal_kg_co2e?.toString() ?? ""}
        avatarUrl={profile?.avatar_url ?? ""}
        preferences={preferences}
      />
    </main>
  );
}