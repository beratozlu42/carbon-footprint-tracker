type EmissionAnswer = {
  factorId: number | null;
  quantity: number;
};

type EmissionFactor = {
  id: number;
  category: string;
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
  const activities = (Object.keys(answers) as Category[]).map((category) => {
    const answer = answers[category];
    if (!answer) {
      throw new Error(`Missing activity answers for ${category}.`);
    }
    if (answer.factorId === null) {
      throw new Error(`Choose an emission factor for ${category}.`);
    }
    if (!Number.isFinite(answer.quantity) || answer.quantity < 0) {
      throw new Error(`Enter a valid non-negative quantity for ${category}.`);
    }

    const factor = factors.find((item) => item.id === answer.factorId);
    if (!factor) {
      throw new Error(`The selected emission factor for ${category} is unavailable.`);
    }
    if (factor.category !== category) {
      throw new Error(`The selected emission factor is not compatible with ${category}.`);
    }
    if (!Number.isFinite(factor.factorKgCo2e) || factor.factorKgCo2e < 0) {
      throw new Error(`The emission factor for ${category} is invalid.`);
    }

    const emissions = answer.quantity * factor.factorKgCo2e;
    if (!Number.isFinite(emissions)) {
      throw new Error(`The emissions result for ${category} is not finite.`);
    }
    return {
      category,
      factor,
      quantity: answer.quantity,
      emissions,
    };
  });

  return {
    activities,
    total: activities.reduce((sum, activity) => sum + activity.emissions, 0),
  };
}