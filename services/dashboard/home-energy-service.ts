import { HOME_ENERGY_ENTRY_COLUMNS, toHomeEnergyEntry } from "@/lib/carbon/home-energy";
import { createClient } from "@/lib/supabase/server";

export type HomeEnergyFactor = {
  id: number;
  name: string;
  unit: string;
  factorKgCo2e: number;
  source: string | null;
};

export async function getHomeEnergyPageData() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return null;

  const [factorsResponse, entriesResponse] = await Promise.all([
    supabase
      .from("emission_factors")
      .select("id, name, unit, factor_kg_co2e, source")
      .eq("category", "energy")
      .eq("is_custom", false)
      .order("name", { ascending: true }),
    supabase
      .from("home_energy_entries")
      .select(HOME_ENERGY_ENTRY_COLUMNS)
      .eq("user_id", user.id)
      .order("updated_at", { ascending: true }),
  ]);
  if (factorsResponse.error) throw factorsResponse.error;
  if (entriesResponse.error) throw entriesResponse.error;

  const entries = (entriesResponse.data ?? []).map(toHomeEnergyEntry);
  const factors: HomeEnergyFactor[] = (factorsResponse.data ?? []).map((factor) => ({
    id: factor.id,
    name: factor.name,
    unit: factor.unit,
    factorKgCo2e: Number(factor.factor_kg_co2e),
    source: factor.source,
  }));

  return {
    today: new Date().toISOString().slice(0, 10),
    factors,
    entries,
  };
}
