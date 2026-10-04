import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Navbar } from "@/components/layout";
import { WizardClient } from "@/components/dashboard/wizard";

export const metadata: Metadata = {
  title: "Footprint Wizard — Carbon Footprint Tracker",
  description: "Build a personal footprint estimate step by step.",
};

export default async function CalculatorWizardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/calculator/wizard");
  }

  const { data, error } = await supabase
    .from("emission_factors")
    .select("id, category, name, unit, factor_kg_co2e, description, source")
    .eq("is_custom", false)
    .order("category", { ascending: true })
    .order("name", { ascending: true });
  const { data: assessment } = await supabase
    .from("footprint_assessments")
    .select("id")
    .eq("user_id", user.id)
    .limit(1)
    .maybeSingle();

  const factors = (data ?? []).map((factor) => ({
    id: factor.id,
    category: factor.category,
    name: factor.name,
    unit: factor.unit,
    factorKgCo2e: Number(factor.factor_kg_co2e),
    description: factor.description,
    source: factor.source,
  }));

  return (
    <main className="min-h-screen bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <Navbar user={user} />
      <WizardClient
        factors={factors}
        queryError={error?.message ?? null}
        wizardCompleted={Boolean(assessment)}
      />
    </main>
  );
}
