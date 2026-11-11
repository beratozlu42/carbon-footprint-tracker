type MassUnit = "g" | "kg";

function normalizeMassUnit(unit: string): MassUnit | null {
  const normalized = unit.trim().toLocaleLowerCase("en").replace(/\s+/g, " ");
  if (["g", "gram", "grams", "gramme", "grammes"].includes(normalized)) return "g";
  if (["kg", "kilogram", "kilograms", "kilogramme", "kilogrammes"].includes(normalized)) return "kg";
  return null;
}

export function convertMassQuantity(
  quantity: number,
  fromUnit: string,
  toUnit: string,
): number | null {
  const from = normalizeMassUnit(fromUnit);
  const to = normalizeMassUnit(toUnit);
  if (!from || !to || !Number.isFinite(quantity) || quantity < 0) return null;
  if (from === to) return quantity;
  return from === "g" ? quantity / 1_000 : quantity * 1_000;
}
