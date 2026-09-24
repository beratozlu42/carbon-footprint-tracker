"use client";

import Link from "next/link";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Props = {
  initialFullName: string;
  email: string;
};

export default function ProfileForm({ initialFullName, email }: Props) {
  const [fullName, setFullName] = useState(initialFullName);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const supabase = createClient();

  const saveProfile = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedName = fullName.trim();
    if (!trimmedName) {
      setError("Please enter your full name.");
      setMessage(null);
      return;
    }

    setIsSaving(true);
    setError(null);
    setMessage(null);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Your session has expired. Please sign in again.");
      setIsSaving(false);
      return;
    }

    const { error: updateError } = await supabase
      .from("profiles")
      .update({ full_name: trimmedName, display_name: trimmedName })
      .eq("id", user.id);

    if (updateError) {
      setError("Could not update your profile. Please try again.");
    } else {
      setFullName(trimmedName);
      setMessage("Profile updated.");
    }
    setIsSaving(false);
  };

  return (
    <div className="mx-auto max-w-2xl px-6 py-12 lg:py-20">
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-700">
          Your profile
        </p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight text-zinc-900">
          Personal details
        </h1>
        <p className="mt-3 text-sm leading-6 text-zinc-600">
          Keep your name up to date for your dashboard and account menu.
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
              value={fullName}
              onChange={(event) => setFullName(event.target.value)}
              className="mt-2 w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-sm text-zinc-900 outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-medium text-zinc-800">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              readOnly
              className="mt-2 w-full rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-2.5 text-sm text-zinc-500"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}
          {message && <p className="text-sm text-emerald-700">{message}</p>}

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
      </div>
    </div>
  );
}
