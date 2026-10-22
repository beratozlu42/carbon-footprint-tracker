import { createClient } from "@/lib/supabase/server";

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (error) throw error;
  return data.user;
}

export async function getCurrentSession() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getSession();

  if (error) throw error;
  return data.session;
}
