import { getCurrentUser } from "@/services/auth/auth-service";

export async function getHomePageUser() {
  return getCurrentUser();
}
