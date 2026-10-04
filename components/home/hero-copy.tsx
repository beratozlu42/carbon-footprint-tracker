import Link from "next/link";
import type { HomeUser } from "./types";
import heroImg from "@/public/hero.png";

type Props = {
  user: HomeUser;
};

export default function HeroCopy({ user }: Props) {
  return (
    <div className="mx-auto flex grid-2 gap-10 items-center max-w-6xl px-6 pt-16 pb-24 lg:pt-24 lg:pb-32 text-left">
      <div className="">
        <span className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-700">
          🌱 Personal sustainability toolkit
        </span>
        <h1 className="mt-6 text-4xl md:text-6xl font-bold tracking-tight text-zinc-900 max-w-4xl">
          Measure, understand, and reduce your{" "}
          <span className="bg-gradient-to-r from-emerald-500 to-teal-600 bg-clip-text text-transparent">
            personal carbon footprint.
          </span>
        </h1>
        <p className="mt-6 text-lg text-zinc-600 max-w-2xl ">
          Log your commute, meals, energy use, and travel. Get realistic CO₂e estimates,
          visualise your trends, and receive personalised reduction tips you can actually follow.
        </p>
        <div className="mt-10 flex flex-wrap items-center gap-3">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-3 font-semibold shadow-lg shadow-emerald-600/20 transition"
          >
            {user ? "Continue to dashboard →" : "Create a free account"}
          </Link>
          <Link
            href="/calculator"
            className="rounded-xl border border-zinc-300 bg-white/70 backdrop-blur px-6 py-3 font-medium text-zinc-800 hover:bg-white transition"
          >
            Try the calculator
          </Link>
        </div>
        {user && (
          <p className="mt-3 text-sm text-emerald-700">
            Signed in as <span className="font-medium">{user.email}</span>
          </p>
        )}
      </div>
      <div className="hidden lg:block">
        <img
          src={heroImg.src}
          alt="Hero image"
          className="mt-10 w-full max-w-lg rounded-xl lg:mt-0"
        />
      </div>
    </div>
  );
}
