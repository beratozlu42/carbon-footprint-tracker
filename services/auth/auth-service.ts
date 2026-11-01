import { createClient } from "@/lib/supabase/server";
import { isUnauthenticatedAuthError } from "@/lib/auth/auth-errors";

export async function getCurrentUser() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();

  if (isUnauthenticatedAuthError(error)) return null;
  if (error) throw error;
  return data.user;
}

export async function getCurrentSession() {
  const supabase = await createClient();
  const { error: userError } = await supabase.auth.getUser();

  if (isUnauthenticatedAuthError(userError)) return null;
  if (userError) throw userError;

  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data.session;
}
