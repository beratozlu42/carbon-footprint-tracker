import { getCurrentUser } from "@/services/auth/auth-service";

export async function getCalculatorPageUser() {
  return getCurrentUser();
}
