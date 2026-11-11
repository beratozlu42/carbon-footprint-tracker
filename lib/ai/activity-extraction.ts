import { z } from "zod";

export const activityCategories = ["transport", "energy", "food", "travel", "shopping"] as const;
export const MAX_ACTIVITY_DESCRIPTION_LENGTH = 2_000;

export const ActivityExtractionRequestSchema = z.object({
  description: z.string().max(MAX_ACTIVITY_DESCRIPTION_LENGTH).trim().min(1),
  acknowledgedGoogleProcessing: z.literal(true),
}).strict();

const ExtractedActivitySchema = z.object({
  category: z.enum(activityCategories).nullable().describe("One of the supported categories, or null if unclear."),
  activityType: z.string().max(120).nullable().describe("A specific named food or exact supported factor name, or null when no reasonable match exists."),
  ingredientInferred: z.boolean().describe("True when a food ingredient was inferred from a composite meal rather than named by the user."),
  quantity: z.number().finite().min(0).max(99_999_999.9999).nullable().describe("A stated quantity or clearly marked standard food-serving estimate, or null if unresolved."),
  quantityEstimated: z.boolean().describe("True only when the quantity is a clearly identified standard serving estimate rather than a quantity stated by the user."),
  unit: z.string().max(40).nullable().describe("The stated unit, using a spelling-only normalization where possible, or null if unclear."),
  additionalDetails: z.string().max(300).describe("Brief stated details or a clear explanation of inferred food components and estimated servings."),
  clarificationQuestion: z.string().max(240).nullable().describe("A short question needed to resolve missing or unsupported details, or null."),
}).strict();

export const ActivityExtractionResponseSchema = z.object({
  activities: z.array(ExtractedActivitySchema).max(10),
}).strict();

export type ExtractedActivity = z.infer<typeof ExtractedActivitySchema>;

export type SupportedActivityFactor = {
  id: number;
  category: string;
  name: string;
  unit: string;
};

export type ResolvedActivityProposal = ExtractedActivity & {
  factorId: number | null;
  resolutionMessage: string | null;
  factorMappingMessage: string | null;
  unitConversion: {
    originalQuantity: number;
    originalUnit: string;
    convertedQuantity: number;
    convertedUnit: string;
  } | null;
};

function normalizeActivityType(value: string): string {
  return value.trim().toLocaleLowerCase("en");
}

const foodFactorAliases: Record<string, string> = {
  "chicken breast": "Chicken / poultry",
  "chicken breasts": "Chicken / poultry",
  "chicken thigh": "Chicken / poultry",
  "chicken thighs": "Chicken / poultry",
  "chicken wing": "Chicken / poultry",
  "chicken wings": "Chicken / poultry",
  "chicken drumstick": "Chicken / poultry",
  "chicken drumsticks": "Chicken / poultry",
  chicken: "Chicken / poultry",
  turkey: "Chicken / poultry",
  "turkey breast": "Chicken / poultry",
  steak: "Beef (herd)",
  "beef steak": "Beef (herd)",
  "ground beef": "Beef (herd)",
  "minced beef": "Beef (herd)",
  beef: "Beef (herd)",
  "pork chop": "Pork",
  "pork chops": "Pork",
  pepperoni: "Pork",
  sausage: "Pork",
  bacon: "Pork",
  ham: "Pork",
  pork: "Pork",
  "brown rice": "Rice",
  "white rice": "Rice",
  rice: "Rice",
  bread: "Bread / wheat products",
  "white bread": "Bread / wheat products",
  "whole wheat bread": "Bread / wheat products",
  "pizza crust": "Bread / wheat products",
  "pizza dough": "Bread / wheat products",
  "pizza base": "Bread / wheat products",
  apple: "Fruit (fresh)",
  apples: "Fruit (fresh)",
  banana: "Fruit (fresh)",
  bananas: "Fruit (fresh)",
  orange: "Fruit (fresh)",
  oranges: "Fruit (fresh)",
  potato: "Vegetables (fresh)",
  potatoes: "Vegetables (fresh)",
  tomato: "Vegetables (fresh)",
  tomatoes: "Vegetables (fresh)",
  "tomato sauce": "Vegetables (fresh)",
  "pizza sauce": "Vegetables (fresh)",
  broccoli: "Vegetables (fresh)",
  carrot: "Vegetables (fresh)",
  carrots: "Vegetables (fresh)",
  mushroom: "Vegetables (fresh)",
  mushrooms: "Vegetables (fresh)",
  "bell pepper": "Vegetables (fresh)",
  "bell peppers": "Vegetables (fresh)",
  onion: "Vegetables (fresh)",
  onions: "Vegetables (fresh)",
  lettuce: "Vegetables (fresh)",
  cheddar: "Cheese",
  mozzarella: "Cheese",
  cheese: "Cheese",
  egg: "Eggs",
  eggs: "Eggs",
};

function normalizeUnit(value: string): string {
  const normalized = value.trim().toLocaleLowerCase("en").replace(/\s+/g, " ");
  const aliases: Record<string, string> = {
    kilometer: "km",
    kilometers: "km",
    kilometre: "km",
    kilometres: "km",
    "kilometer(s)": "km",
    "kilometre(s)": "km",
    kilogram: "kg",
    kilograms: "kg",
    "kilogram(s)": "kg",
    gram: "g",
    grams: "g",
    gramme: "g",
    grammes: "g",
    "gram(s)": "g",
    "gramme(s)": "g",
    kilowatt_hour: "kwh",
    "kilowatt hour": "kwh",
    "kilowatt hours": "kwh",
    "kilowatt-hour": "kwh",
    "kilowatt-hours": "kwh",
    euro: "eur",
    euros: "eur",
  };
  return aliases[normalized] ?? normalized;
}

function resolved(
  activity: ExtractedActivity,
  factorId: number | null,
  resolutionMessage: string | null,
  factorMappingMessage: string | null = null,
  unitConversion: ResolvedActivityProposal["unitConversion"] = null,
): ResolvedActivityProposal {
  return {
    ...activity,
    factorId,
    resolutionMessage,
    factorMappingMessage,
    unitConversion,
  };
}

export function resolveExtractedActivities(
  activities: ExtractedActivity[],
  factors: SupportedActivityFactor[],
): ResolvedActivityProposal[] {
  return activities.map((activity) => {
    const exactFactor =
      activity.category && activity.activityType
        ? factors.find(
            (candidate) =>
              candidate.category === activity.category &&
              normalizeActivityType(candidate.name) === normalizeActivityType(activity.activityType!),
          )
        : undefined;

    const aliasFactorName = activity.activityType
      ? foodFactorAliases[normalizeActivityType(activity.activityType)]
      : undefined;
    const aliasFactor = aliasFactorName
      ? factors.find(
          (candidate) =>
            candidate.category === "food" &&
            normalizeActivityType(candidate.name) === normalizeActivityType(aliasFactorName),
        )
      : undefined;
    const factor = exactFactor ?? aliasFactor;
    const wasMappedToFoodFactor = Boolean(aliasFactor && !exactFactor);
    const resolvedActivity = wasMappedToFoodFactor
      ? { ...activity, category: "food" as const }
      : activity;
    const factorMappingMessage = wasMappedToFoodFactor
      ? `Using the broad ${aliasFactor!.name} factor for ${activity.activityType}.`
      : null;

    if (!resolvedActivity.category || !resolvedActivity.activityType) {
      return resolved(
        resolvedActivity,
        null,
        "Choose a category and supported activity type.",
        factorMappingMessage,
      );
    }

    if (!factor) {
      return resolved(
        resolvedActivity,
        null,
        "This activity does not match a supported factor. Choose a factor manually or remove it.",
        factorMappingMessage,
      );
    }

    if (resolvedActivity.quantity === null) {
      return resolved(
        resolvedActivity,
        factor.id,
        `Enter a quantity in ${factor.unit}.`,
        factorMappingMessage,
      );
    }

    if (resolvedActivity.unit && normalizeUnit(resolvedActivity.unit) === normalizeUnit(factor.unit)) {
      return resolved(resolvedActivity, factor.id, null, factorMappingMessage);
    }

    const convertedQuantity =
      normalizeUnit(resolvedActivity.unit ?? "") === "g" &&
      normalizeUnit(factor.unit) === "kg"
        ? resolvedActivity.quantity / 1_000
        : null;
    if (convertedQuantity !== null) {
      return resolved(
        { ...resolvedActivity, quantity: convertedQuantity, unit: factor.unit },
        factor.id,
        null,
        factorMappingMessage,
        {
          originalQuantity: resolvedActivity.quantity,
          originalUnit: resolvedActivity.unit!,
          convertedQuantity,
          convertedUnit: factor.unit,
        },
      );
    }

    return resolved(
      resolvedActivity,
      factor.id,
      `This factor uses ${factor.unit}; no conversion from ${resolvedActivity.unit || "an unspecified unit"} was applied. Enter a quantity in ${factor.unit}.`,
      factorMappingMessage,
    );
  });
}
