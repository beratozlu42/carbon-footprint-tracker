"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { categoryLabel } from "@/components/dashboard/constants";
import type { FocusCategory, UserPreferences } from "@/lib/user-preferences";

type Props = {
  initialFullName: string;
  email: string;
  country: string;
  city: string;
  yearlyGoalKgCo2e: string;
  avatarUrl: string;
  preferences: UserPreferences;
};

type ProfileValues = {
  fullName: string;
  country: string;
  city: string;
  yearlyGoalKgCo2e: string;
  avatarUrl: string;
  preferences: UserPreferences;
};

export default function ProfileForm({
  initialFullName,
  email,
  country,
  city,
  yearlyGoalKgCo2e,
  avatarUrl,
  preferences,
}: Props) {
  const initialValues: ProfileValues = {
    fullName: initialFullName,
    country,
    city,
    yearlyGoalKgCo2e,
    avatarUrl,
    preferences,
  };
  const [profile, setProfile] = useState(initialValues);
  const [formValues, setFormValues] = useState(initialValues);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const supabase = createClient();
  const initials = profile.fullName
    .trim()
    .split(/\s+/)
    .map((part) => part.charAt(0))
    .join("")
    .slice(0, 2)
    .toUpperCase() || "U";

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = formValues.fullName.trim();
    const yearlyGoal = formValues.yearlyGoalKgCo2e.trim();

    if (!trimmedName) {
      setError("Please enter your full name.");
      setMessage(null);
      return;
    }
    if (yearlyGoal && (!Number.isFinite(Number(yearlyGoal)) || Number(yearlyGoal) < 0)) {
      setError("Enter a valid non-negative yearly goal.");
      setMessage(null);
      return;
    }

    setIsSaving(true);
    setError(null);
    setMessage(null);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Your session has expired. Please sign in again.");
        return;
      }

      const updatedValues: ProfileValues = {
        fullName: trimmedName,
        country: formValues.country.trim(),
        city: formValues.city.trim(),
        yearlyGoalKgCo2e: yearlyGoal,
        avatarUrl: formValues.avatarUrl.trim(),
        preferences: formValues.preferences,
      };
      const { error: updateError } = await supabase
        .from("profiles")
        .update({
          full_name: updatedValues.fullName,
          display_name: updatedValues.fullName,
          country: updatedValues.country || null,
          city: updatedValues.city || null,
          yearly_goal_kg_co2e: yearlyGoal ? Number(yearlyGoal) : null,
          avatar_url: updatedValues.avatarUrl || null,
          check_in_frequency: updatedValues.preferences.checkInFrequency,
          main_goal: updatedValues.preferences.mainGoal,
          time_commitment: updatedValues.preferences.timeCommitment,
          focus_categories: updatedValues.preferences.focusCategories,
          recommendation_style: updatedValues.preferences.recommendationStyle,
        })
        .eq("id", user.id);

      if (updateError) {
        setError("Could not update your profile. Please try again.");
      } else {
        setProfile(updatedValues);
        setFormValues(updatedValues);
        setMessage("Profile updated.");
      }
    } catch {
      setError("Could not update your profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const updatePreferences = (updates: Partial<UserPreferences>) => {
    setFormValues((current) => ({
      ...current,
      preferences: { ...current.preferences, ...updates },
    }));
  };

  return (
    <div className="mx-auto max-w-3xl px-6 py-12 lg:py-20">
      <div className="mb-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Your profile
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900">
          Profile settings
        </h1>
      </div>

      <section
        aria-label="Profile card"
        className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm"
      >
        <div className="flex items-center gap-5 border-b border-zinc-200 bg-gradient-to-r from-emerald-50 to-white p-6 sm:p-8">
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-xl bg-emerald-700 text-xl font-bold text-white">
            {profile.avatarUrl ? (
              <img
                src={profile.avatarUrl}
                alt="User avatar"
                className="w-16 h-16 rounded-xl object-cover"
              />
            ) : (
              <span>{initials}</span>
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
              Account profile
            </p>
            <h2 className="mt-1 truncate text-2xl font-semibold text-zinc-900">
              {profile.fullName || "Your name"}
            </h2>
            <p className="mt-1 truncate text-sm text-zinc-600">{email}</p>
          </div>
        </div>
        <dl className="grid gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Location
            </dt>
            <dd className="mt-1 font-medium text-zinc-900">
              {[profile.city, profile.country].filter(Boolean).join(", ") || "Not set"}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500">
              Yearly goal
            </dt>
            <dd className="mt-1 font-medium text-zinc-900">
              {profile.yearlyGoalKgCo2e
                ? `${Number(profile.yearlyGoalKgCo2e).toLocaleString()} kg CO₂e`
                : "Not set"}
            </dd>
          </div>
        </dl>
      </section>

      <section className="mt-8 rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <h2 className="text-xl font-semibold text-zinc-900">Edit your details</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Changes here update your saved profile.
        </p>

        <form onSubmit={saveProfile} className="mt-8 space-y-5">
          <div>
            <label htmlFor="full-name" className="block text-sm font-medium text-zinc-800">
              Full name
            </label>
            <input
              id="full-name"
              type="text"
              required
              autoComplete="name"
              value={formValues.fullName}
              onChange={(event) => setFormValues({ ...formValues, fullName: event.target.value })}
              className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="country" className="block text-sm font-medium text-zinc-800">
                Country
              </label>
              <input
                id="country"
                type="text"
                autoComplete="country-name"
                placeholder="e.g. United States"
                value={formValues.country}
                onChange={(event) => setFormValues({ ...formValues, country: event.target.value })}
                className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
            <div>
              <label htmlFor="city" className="block text-sm font-medium text-zinc-800">
                City
              </label>
              <input
                id="city"
                type="text"
                autoComplete="address-level2"
                placeholder="e.g. New York"
                value={formValues.city}
                onChange={(event) => setFormValues({ ...formValues, city: event.target.value })}
                className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
              />
            </div>
          </div>

          <div>
            <label htmlFor="yearly-goal" className="block text-sm font-medium text-zinc-800">
              Yearly carbon goal (kg CO₂e)
            </label>
            <input
              id="yearly-goal"
              type="number"
              min="0"
              step="0.01"
              placeholder="e.g. 1000"
              value={formValues.yearlyGoalKgCo2e}
              onChange={(event) => setFormValues({ ...formValues, yearlyGoalKgCo2e: event.target.value })}
              className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <fieldset className="space-y-5 rounded-xl border border-zinc-200 p-5">
            <legend className="px-2 text-base font-semibold text-zinc-900">Check-in &amp; support preferences</legend>
            <label className="block text-sm font-medium text-zinc-800">
              Check-in frequency
              <select
                value={formValues.preferences.checkInFrequency}
                onChange={(event) => updatePreferences({ checkInFrequency: event.target.value as UserPreferences["checkInFrequency"] })}
                className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-normal text-zinc-900"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
              </select>
            </label>

            <label className="block text-sm font-medium text-zinc-800">
              Main goal <span className="font-normal text-zinc-500">(optional)</span>
              <select
                value={formValues.preferences.mainGoal ?? ""}
                onChange={(event) => updatePreferences({ mainGoal: event.target.value ? event.target.value as UserPreferences["mainGoal"] : null })}
                className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-normal text-zinc-900"
              >
                <option value="">Not set</option>
                <option value="understand_footprint">Understand my carbon footprint</option>
                <option value="reduce_footprint">Reduce my carbon footprint</option>
                <option value="track_habits">Track my habits</option>
                <option value="learn_sustainable_lifestyle">Learn about a sustainable lifestyle</option>
              </select>
            </label>

            <label className="block text-sm font-medium text-zinc-800">
              Time commitment <span className="font-normal text-zinc-500">(optional)</span>
              <select
                value={formValues.preferences.timeCommitment ?? ""}
                onChange={(event) => updatePreferences({ timeCommitment: event.target.value ? event.target.value as UserPreferences["timeCommitment"] : null })}
                className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-normal text-zinc-900"
              >
                <option value="">Not set</option>
                <option value="as_little_as_possible">As little time as possible</option>
                <option value="about_one_minute_daily">About 1 minute a day</option>
                <option value="more_details">I’m happy to enter more details</option>
              </select>
            </label>

            <fieldset>
              <legend className="text-sm font-medium text-zinc-800">
                Areas to improve <span className="font-normal text-zinc-500">(optional)</span>
              </legend>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {(["transport", "energy", "food", "travel", "shopping"] satisfies FocusCategory[]).map((category) => (
                  <label key={category} className="flex items-center gap-2 text-sm text-zinc-700">
                    <input
                      type="checkbox"
                      checked={formValues.preferences.focusCategories.includes(category)}
                      onChange={(event) => {
                        const focusCategories = event.target.checked
                          ? [...formValues.preferences.focusCategories, category]
                          : formValues.preferences.focusCategories.filter((value) => value !== category);
                        updatePreferences({ focusCategories });
                      }}
                      className="h-4 w-4 accent-emerald-700"
                    />
                    {categoryLabel[category]}
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="block text-sm font-medium text-zinc-800">
              Recommendation style <span className="font-normal text-zinc-500">(optional)</span>
              <select
                value={formValues.preferences.recommendationStyle ?? ""}
                onChange={(event) => updatePreferences({ recommendationStyle: event.target.value ? event.target.value as UserPreferences["recommendationStyle"] : null })}
                className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2.5 font-normal text-zinc-900"
              >
                <option value="">Not set</option>
                <option value="quick_tips">Quick tips</option>
                <option value="detailed">Detailed recommendations</option>
                <option value="weekly_challenges">Small weekly challenges</option>
                <option value="none">No recommendations</option>
              </select>
            </label>
          </fieldset>

          <div>
            <label htmlFor="avatar-url" className="block text-sm font-medium text-zinc-800">
              Avatar URL
            </label>
            <input
              id="avatar-url"
              type="url"
              value={formValues.avatarUrl}
              onChange={(event) => setFormValues({ ...formValues, avatarUrl: event.target.value })}
              className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-zinc-800">
              Email (managed by your sign-in provider)
            </label>
            <input
              id="email"
              type="email"
              value={email}
              readOnly
              className="mt-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-500"
            />
          </div>

          {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
          {message && <p role="status" className="text-sm text-emerald-700">{message}</p>}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={isSaving}
              className="rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {isSaving ? "Saving..." : "Save changes"}
            </button>
            <Link
              href="/dashboard"
              className="rounded-lg border border-zinc-300 px-4 py-2.5 text-sm font-medium text-zinc-700 transition hover:bg-zinc-50"
            >
              Back to dashboard
            </Link>
          </div>
        </form>
      </section>
    </div>
  );
}
