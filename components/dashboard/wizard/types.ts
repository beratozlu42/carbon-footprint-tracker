export type WizardStepId =
  | "intro"
  | "transport"
  | "energy"
  | "food"
  | "travel"
  | "shopping"
  | "result";

export type WizardAnswerValue = string | number | boolean | null;

export type WizardCategory = Exclude<WizardStepId, "intro" | "result">;

export type WizardFactor = {
  id: number;
  category: WizardCategory;
  name: string;
  unit: string;
  factorKgCo2e: number;
  description: string | null;
  source: string | null;
};

export type WizardChoice =
  | {
      id: string;
      label: string;
      description: string;
      factorName: string;
      estimatedQuantity: number;
      isCustom?: false;
    }
  | {
      id: "custom";
      label: string;
      description: string;
      isCustom: true;
    };

export type WizardCategoryAnswer = {
  factorId: number | null;
  choiceId: string | null;
  quantity: number;
};

export type WizardAnswers = Partial<Record<WizardCategory, WizardCategoryAnswer>>;

export type WizardState = {
  currentStepIndex: number;
  answers: WizardAnswers;
};

export type DailyAdjustmentDirection = "less" | "same" | "more";

export type DailyAdjustmentEntry = {
  category: string;
  direction: DailyAdjustmentDirection;
  note?: string;
};

export type DailyAdjustment = DailyAdjustmentEntry;
