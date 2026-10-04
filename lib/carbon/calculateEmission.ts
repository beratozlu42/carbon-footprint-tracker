type EmissionAnswer = {
  factorId: number | null;
  quantity: number;
};

type EmissionFactor = {
  id: number;
  name: string;
  unit: string;
  factorKgCo2e: number;
  source: string | null;
};

export type CalculatedEmission<Category extends string> = {
  category: Category;
  factor: EmissionFactor;
  quantity: number;
  emissions: number;
};

export function calculateEmission<Category extends string>(
  answers: Partial<Record<Category, EmissionAnswer>>,
  factors: EmissionFactor[],
): {
  activities: CalculatedEmission<Category>[];
  total: number;
} {
  const activities = (Object.keys(answers) as Category[]).flatMap((category) => {
    const answer = answers[category];
    if (!answer || answer.factorId === null) return [];

    const factor = factors.find((item) => item.id === answer.factorId);
    const quantity = answer.quantity;

    return factor && Number.isFinite(quantity) && quantity >= 0
      ? [{ category: category as Category, factor, quantity, emissions: quantity * factor.factorKgCo2e }]
      : [];
  });

  return {
    activities,
    total: activities.reduce((sum, activity) => sum + activity.emissions, 0),
  };
}