import { createClient } from "@/lib/supabase/server";

export async function getDashboardProfileData() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("full_name, display_name, country, city, yearly_goal_kg_co2e, avatar_url")
    .eq("id", user.id)
    .maybeSingle();
  if (error) throw error;

  return {
    user,
    profile,
    initialFullName:
      profile?.full_name ??
      profile?.display_name ??
      user.user_metadata?.full_name ??
      user.email?.split("@")[0] ??
      "",
  };
}
