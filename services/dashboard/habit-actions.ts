"use server";

import { createClient } from "@/lib/supabase/server";
import type { HabitFrequency } from "@/lib/carbon/habits";

const categories = ["transport", "energy", "food", "travel", "shopping"] as const;
type ActivityCategory = (typeof categories)[number];

export type HabitInput = {
  id?: string;
  category: string;
  emissionFactorId: number;
  amount: number;
  frequency: string;
  activeDays: number[];
};

function isValidUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value);
}

function isValidDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

function isHabitFrequency(value: string): value is HabitFrequency {
  return ["daily", "weekdays", "weekends", "weekly", "custom"].includes(value);
}

export async function saveHabit(input: HabitInput): Promise<{ error?: string }> {
  if (!input || typeof input !== "object") return { error: "Enter valid habit details." };
  if (typeof input.category !== "string" || !categories.includes(input.category as ActivityCategory)) {
    return { error: "Choose a valid activity category." };
  }
  if (input.category === "energy") {
    return { error: "Home Energy is managed by period. Use the Home Energy page instead." };
  }
  if (!Number.isSafeInteger(input.emissionFactorId) || input.emissionFactorId < 1) {
    return { error: "Choose an activity type." };
  }
  if (!Number.isFinite(input.amount) || input.amount <= 0 || input.amount > 99_999_999.9999) {
    return { error: "Enter a quantity greater than zero within the supported range." };
  }
  if (typeof input.frequency !== "string" || !isHabitFrequency(input.frequency)) {
    return { error: "Choose a valid routine frequency." };
  }
  if (!Array.isArray(input.activeDays) || input.activeDays.some((day) => !Number.isInteger(day) || day < 1 || day > 7)) {
    return { error: "Choose valid weekdays." };
  }
  if (input.frequency === "weekly" && input.activeDays.length !== 1) {
    return { error: "Choose one weekday for a weekly routine." };
  }
  if (input.frequency === "custom" && input.activeDays.length === 0) {
    return { error: "Choose at least one weekday for a custom routine." };
  }
  if (["daily", "weekdays", "weekends"].includes(input.frequency) && input.activeDays.length !== 0) {
    return { error: "Weekday selections do not apply to this frequency." };
  }
  if (input.id !== undefined && (typeof input.id !== "string" || !isValidUuid(input.id))) {
    return { error: "The routine could not be identified." };
  }

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return { error: "Please sign in again before saving a routine." };

  const { error } = await supabase.rpc("save_habit_version", {
    p_habit_id: input.id ?? null,
    p_category: input.category,
    p_emission_factor_id: input.emissionFactorId,
    p_amount: Number(input.amount.toFixed(4)),
    p_frequency: input.frequency,
    p_active_days: input.activeDays.length ? input.activeDays : null,
  });
  if (error) return { error: error.message };
  return {};
}

export async function archiveHabit(id: string): Promise<{ error?: string }> {
  if (typeof id !== "string" || !isValidUuid(id)) return { error: "The routine could not be identified." };

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return { error: "Please sign in again before updating a routine." };

  const { data, error } = await supabase.rpc("archive_habit", { p_habit_id: id });
  if (error) return { error: error.message };
  if (!data) return { error: "This routine is no longer active. Reload and try again." };
  return {};
}

export async function saveHabitAdjustment(
  habitId: string,
  logDate: string,
  level: "less" | "normal" | "more" | "none",
): Promise<{ error?: string }> {
  if (typeof habitId !== "string" || !isValidUuid(habitId)) return { error: "The routine could not be identified." };
  if (!isValidDate(logDate)) return { error: "Choose a valid date." };
  if (logDate > new Date().toISOString().slice(0, 10)) return { error: "Routine adjustments must be for today or earlier." };
  if (!["less", "normal", "more", "none"].includes(level)) return { error: "Choose a valid routine adjustment." };

  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();
  if (authError) throw authError;
  if (!user) return { error: "Please sign in again before updating a routine." };

  const { error } = await supabase.rpc("save_habit_adjustment", {
    p_habit_id: habitId,
    p_log_date: logDate,
    p_level: level,
  });
  if (error) return { error: error.message };
  return {};
}
