"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Mode = "signin" | "signup";

export default function LoginPageClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = searchParams.get("next") ?? "/dashboard";
  const callbackError = searchParams.get("error");

  const supabase = createClient();
  const [mode, setMode] = useState<Mode>("signin");
  const [fullName, setFullName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [country, setCountry] = useState("");
  const [city, setCity] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "error" | "success"; text: string } | null>(
    callbackError ? { type: "error", text: "Sign-in link expired or was invalid. Please try again." } : null,
  );

  const origin = typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  async function handleEmail(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    try {
      if (mode === "signup") {
        const trimmedFullName = fullName.trim();
        const trimmedDisplayName = displayName.trim() || trimmedFullName;
        if (!trimmedFullName) {
          setMessage({ type: "error", text: "Please enter your full name." });
          return;
        }

        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: trimmedFullName,
              display_name: trimmedDisplayName,
              country: country.trim() || null,
              city: city.trim() || null,
            },
            emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`,
          },
        });
        if (error) throw error;
        const safeNext = redirectTo.startsWith("/") ? redirectTo : "/dashboard";
        if (data?.session) {
          router.push(safeNext);
          router.refresh();
        } else {
          setMessage({
            type: "success",
            text: "Account created. You can sign in now with your email and password.",
          });
          setMode("signin");
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        const safeNext = redirectTo.startsWith("/") ? redirectTo : "/dashboard";
        router.push(safeNext);
        router.refresh();
      }
    } catch (err) {
      const text = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setMessage({ type: "error", text });
    } finally {
      setLoading(false);
    }
  }

  async function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    setMessage(null);
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: `${origin}/auth/callback?next=${encodeURIComponent(redirectTo)}`,
        },
      });
      if (error) throw error;
      setMessage({ type: "success", text: "Magic link sent! Check your inbox." });
    } catch (err) {
      const text = err instanceof Error ? err.message : "Could not send magic link.";
      setMessage({ type: "error", text });
    } finally {
      setLoading(false);
    }
  }  

  const modeIsSignin = mode === "signin";

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10 bg-gradient-to-br from-emerald-50 via-white to-teal-50">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Link href="/" className="inline-flex items-center gap-2 text-emerald-700 font-semibold">
            <span className="inline-block h-6 w-6 rounded-full bg-gradient-to-br from-emerald-400 to-teal-600" />
            Carbon Footprint Tracker
          </Link>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-zinc-900">
            {modeIsSignin ? "Welcome back" : "Create your account"}
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            {modeIsSignin
              ? "Sign in to track and reduce your personal carbon footprint."
              : "Start monitoring your emissions in under a minute."}
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-200/80 bg-white/70 backdrop-blur p-6 shadow-sm">
          <div className="grid grid-cols-2 gap-2 mb-6 rounded-xl bg-zinc-100 p-1 text-sm font-medium">
            <button
              type="button"
              onClick={() => setMode("signin")}
              className={`py-2 rounded-lg transition ${
                modeIsSignin
                  ? "bg-white text-zinc-900 shadow"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => setMode("signup")}
              className={`py-2 rounded-lg transition ${
                !modeIsSignin
                  ? "bg-white text-zinc-900 shadow"
                  : "text-zinc-600 hover:text-zinc-900"
              }`}
            >
              Sign up
            </button>
          </div>

          {message && (
            <div
              className={`mb-4 rounded-lg px-3 py-2 text-sm ${
                message.type === "error"
                  ? "bg-red-50 text-red-700 border border-red-100"
                  : "bg-emerald-50 text-emerald-700 border border-emerald-100"
              }`}
            >
              {message.text}
            </div>
          )}

          <form onSubmit={handleEmail} className="space-y-3">
            {!modeIsSignin && (
              <div className="space-y-3">
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    autoComplete="name"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/60"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-zinc-700">
                    Display name <span className="font-normal text-zinc-500">(optional)</span>
                  </label>
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Name shown in your dashboard"
                    autoComplete="nickname"
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/60"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-700">
                      Country <span className="font-normal text-zinc-500">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      placeholder="Country"
                      autoComplete="country-name"
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/60"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-700">
                      City <span className="font-normal text-zinc-500">(optional)</span>
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      autoComplete="address-level2"
                      className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/60"
                    />
                  </div>
                </div>
              </div>
            )}
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/60 focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-700 mb-1">
                Password
              </label>
              <input
                type="password"
                required={modeIsSignin || true}
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={modeIsSignin ? "Your password" : "At least 6 characters"}
                className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/60 focus:border-emerald-500"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white py-2.5 text-sm font-semibold transition shadow-sm"
            >
              {loading
                ? "Please wait…"
                : modeIsSignin
                  ? "Sign in with password"
                  : "Create account"}
            </button>
          </form>

          {/* <div className="my-5 flex items-center gap-3 text-xs text-zinc-500">
            <div className="flex-1 h-px bg-zinc-200" />
            OR
            <div className="flex-1 h-px bg-zinc-200" />
          </div> */}

          {/* <form onSubmit={handleMagicLink} className="flex gap-2 mb-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="email for magic link"
              className="flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-emerald-500/60 focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-50 disabled:opacity-60"
            >
              Email me a link
            </button>
          </form>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleOAuth("google")}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-lg border border-zinc-300 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-60"
            >
              Google
            </button>
            <button
              type="button"
              onClick={() => handleOAuth("github")}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-lg border border-zinc-300 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-60"
            >
              GitHub
            </button>
            <button
              type="button"
              onClick={() => handleOAuth("apple")}
              disabled={loading}
              className="flex items-center justify-center gap-2 rounded-lg border border-zinc-300 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-60"
            >
              Apple
            </button>
          </div>

          <p className="mt-6 text-center text-xs text-zinc-500">
            {modeIsSignin ? "Don't have an account?" : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => setMode(modeIsSignin ? "signup" : "signin")}
              className="text-emerald-600 font-medium hover:underline"
            >
              {modeIsSignin ? "Sign up" : "Sign in"}
            </button>
          </p> */}
        </div>

        <p className="mt-6 text-center text-xs text-zinc-500">
          By continuing you agree to process your data to calculate your carbon footprint estimates.
        </p>
      </div>
    </div>
  );
}
