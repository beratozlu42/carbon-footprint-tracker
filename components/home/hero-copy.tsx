"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import type { HomeUser } from "./types";

type Props = {
  user: HomeUser;
};

const headingVerbs = [
  { text: "Measure", color: "bg-amber-500" },
  { text: "Understand", color: "bg-sky-500" },
  { text: "Reduce", color: "bg-emerald-500" },
];

export default function HeroCopy({ user }: Props) {
  const [verbIndex, setVerbIndex] = useState(0);
  const headingVerb = headingVerbs[verbIndex];

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setVerbIndex((current) => (current + 1) % headingVerbs.length);
    }, 3_000);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <div className="mx-auto flex min-h-[calc(90svh-4rem)] bg-[#f4f9f9] flex-col items-center px-6 pt-16 text-center sm:pt-[10rem]">
      <div className="max-w-6xl">
        <h1 className="mx-auto text-4xl font-extrabold leading-[1.08] tracking-tight text-black sm:text-5xl md:text-[5.25rem]">
          <span key={headingVerb.text} className={`inline-block animation-fade-in px-6 text-white rounded-full ${headingVerb.color}`}>
            {headingVerb.text}
          </span>{" "}
          your personal <span className="underline text-emerald-600">carbon footprint</span>.
        </h1>
        <p className="mx-auto mt-10 max-w-2xl text-sm leading-[1.25] text-black sm:text-lg">
          Log your commute, meals, energy use, and travel. Get realistic CO₂e estimates,
          visualise your trends, and receive personalised reduction tips you can actually follow.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="rounded-[0.65rem] bg-emerald-600 px-6 py-3 text-md font-bold text-white transition hover:bg-emerald-700"
          >
            {user ? "Continue to dashboard" : "Create a free account"}
          </Link>
          <Link
            href="/calculator"
            className="rounded-[0.65rem] border border-zinc-700 bg-white px-6 py-3 text-md font-bold text-black transition hover:bg-zinc-50"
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
    </div>
  );
}
