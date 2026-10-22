import type { WizardFactor } from "@/components/dashboard/wizard/types";
import { createClient } from "@/lib/supabase/server";

export async function getWizardPageData() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const [factorsResponse, assessmentResponse] = await Promise.all([
    supabase
      .from("emission_factors")
      .select("id, category, name, unit, factor_kg_co2e, description, source")
      .eq("is_custom", false)
      .order("category", { ascending: true })
      .order("name", { ascending: true }),
    supabase
      .from("footprint_assessments")
      .select("id")
      .eq("user_id", user.id)
      .limit(1)
      .maybeSingle(),
  ]);
  if (assessmentResponse.error) throw assessmentResponse.error;

  const factors: WizardFactor[] = (factorsResponse.data ?? []).map((factor) => ({
    id: factor.id,
    category: factor.category as WizardFactor["category"],
    name: factor.name,
    unit: factor.unit,
    factorKgCo2e: Number(factor.factor_kg_co2e),
    description: factor.description,
    source: factor.source,
  }));

  return {
    factors,
    queryError: factorsResponse.error?.message ?? null,
    wizardCompleted: Boolean(assessmentResponse.data),
  };
}
