import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/layout";
import { ProfileForm } from "@/components/profile";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Profile — Carbon Footprint Tracker",
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/profile");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, display_name")
    .eq("id", user.id)
    .maybeSingle();

  const initialFullName =
    profile?.full_name ??
    profile?.display_name ??
    user.user_metadata?.full_name ??
    user.email?.split("@")[0] ??
    "";

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <Navbar user={user} />
      <ProfileForm initialFullName={initialFullName} email={user.email ?? ""} />
    </main>
  );
}
