import type { Metadata } from "next";
import { Navbar } from "@/components/layout";
import { CalculatorClient } from "@/components/calculator";
import { getCalculatorPageUser } from "@/services/calculator/calculator-service";

export const metadata: Metadata = {
  title: "Carbon Calculator — Carbon Footprint Tracker",
  description: "Estimate your weekly carbon footprint without creating an account.",
};

export default async function CalculatorPage() {
  const user = await getCalculatorPageUser();

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <Navbar user={user} />
      <CalculatorClient />
    </main>
  );
}
