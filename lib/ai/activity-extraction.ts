import { z } from "zod";

export const activityCategories = ["transport", "energy", "food", "travel", "shopping"] as const;
export const MAX_ACTIVITY_DESCRIPTION_LENGTH = 2_000;

export const ActivityExtractionRequestSchema = z.object({
  description: z.string().max(MAX_ACTIVITY_DESCRIPTION_LENGTH).trim().min(1),
  acknowledgedGoogleProcessing: z.literal(true),
}).strict();

const ExtractedActivitySchema = z.object({
  category: z.enum(activityCategories).nullable().describe("One of the supported categories, or null if unclear."),
  activityType: z.string().max(120).nullable().describe("Exact supported factor name, or null when no exact match exists."),
  quantity: z.number().finite().min(0).max(99_999_999.9999).nullable().describe("A quantity stated in the input without conversion, or null if unclear."),
  unit: z.string().max(40).nullable().describe("The stated unit, using a spelling-only normalization where possible, or null if unclear."),
  additionalDetails: z.string().max(300).describe("Brief details explicitly stated by the user that may help review this activity."),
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
};

function normalizeActivityType(value: string): string {
  return value.trim().toLocaleLowerCase("en");
}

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

export function resolveExtractedActivities(
  activities: ExtractedActivity[],
  factors: SupportedActivityFactor[],
): ResolvedActivityProposal[] {
  return activities.map((activity) => {
    const factor =
      activity.category && activity.activityType
        ? factors.find(
            (candidate) =>
              candidate.category === activity.category &&
              normalizeActivityType(candidate.name) === normalizeActivityType(activity.activityType!),
          )
        : undefined;

    if (!activity.category || !activity.activityType) {
      return {
        ...activity,
        factorId: null,
        resolutionMessage: "Choose a category and supported activity type.",
      };
    }

    if (!factor) {
      return {
        ...activity,
        factorId: null,
        resolutionMessage: "This activity does not exactly match a supported factor. Choose a factor manually or remove it.",
      };
    }

    if (!activity.unit || normalizeUnit(activity.unit) !== normalizeUnit(factor.unit)) {
      return {
        ...activity,
        factorId: factor.id,
        resolutionMessage: `This factor uses ${factor.unit}; no conversion from ${activity.unit || "an unspecified unit"} was applied. Enter a quantity in ${factor.unit}.`,
      };
    }

    if (activity.quantity === null) {
      return {
        ...activity,
        factorId: factor.id,
        resolutionMessage: `Enter a quantity in ${factor.unit}.`,
      };
    }

    return {
      ...activity,
      factorId: factor.id,
      resolutionMessage: null,
    };
  });
}
