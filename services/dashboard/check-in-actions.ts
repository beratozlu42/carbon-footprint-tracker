"use server";

import { createClient } from "@/lib/supabase/server";
import type { CheckInCategory } from "@/components/dashboard/check-in/types";
import type { CheckInFrequency } from "@/lib/user-preferences";

type CheckInSelectionInput = {
  category: CheckInCategory;
  choiceId: string;
  emissionFactorId: number;
  amount: number;
};

type SaveCheckInInput = {
  logDate: string;
  frequency: CheckInFrequency;
  selections: CheckInSelectionInput[];
};

const categories: CheckInCategory[] = ["transport", "energy", "food", "travel", "shopping"];

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export async function saveCheckIn(input: SaveCheckInInput): Promise<{ error?: string }> {
  if (
    !input ||
    !isValidDate(input.logDate) ||
    !["daily", "weekly"].includes(input.frequency) ||
    !Array.isArray(input.selections) ||
    input.selections.length === 0 ||
    input.selections.some(
      (selection) =>
        !selection ||
        !categories.includes(selection.category) ||
        typeof selection.choiceId !== "string" ||
        selection.choiceId.trim() === "" ||
        !Number.isSafeInteger(selection.emissionFactorId) ||
        selection.emissionFactorId < 1 ||
        !Number.isFinite(selection.amount) ||
        selection.amount < 0,
    )
  ) {
    return { error: "Choose an option and enter a valid amount before saving." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return { error: "Please sign in again before saving your check-in." };

  const { error } = await supabase.rpc("save_activity_checkin", {
    p_log_date: input.logDate,
    p_frequency: input.frequency,
    p_selections: input.selections.map((selection) => ({
      category: selection.category,
      choice_id: selection.choiceId,
      emission_factor_id: selection.emissionFactorId,
      amount: selection.amount,
    })),
  });
  if (error) return { error: error.message };
  return {};
}
