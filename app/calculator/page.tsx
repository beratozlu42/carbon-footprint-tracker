import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout";
import { CalculatorClient } from "@/components/calculator";

export const metadata: Metadata = {
  title: "Carbon Calculator — Carbon Footprint Tracker",
  description: "Estimate your weekly carbon footprint without creating an account.",
};

export default async function CalculatorPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <Navbar user={user} />
      <CalculatorClient />
    </main>
  );
}
