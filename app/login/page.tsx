import { Suspense } from "react";
import LoginPageClient from "@/components/auth/login-page";

export const metadata = {
  title: "Sign in — Carbon Footprint Tracker",
  description: "Sign in or create an account to start tracking your personal carbon footprint.",
};

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center text-sm">Loading…</div>}>
      <LoginPageClient />
    </Suspense>
  );
}
