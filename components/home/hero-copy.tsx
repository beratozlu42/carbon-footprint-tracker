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
    <div className="mx-auto flex min-h-[calc(90svh-4rem)] flex-col mb-10 items-center bg-[#f4f9f9] px-4 pt-16 text-center sm:px-6 sm:pt-28">
      <div className="max-w-6xl">
        <h1 className="mx-auto text-5xl font-extrabold leading-tight tracking-tight text-black md:text-[5.25rem]">
          <span key={headingVerb.text} className={`inline-block rounded-full px-3 text-white sm:px-6 ${headingVerb.color} animation-fade-in`}>
            {headingVerb.text}
          </span>{" "}
          your personal <span className="underline text-emerald-600">carbon footprint</span>.
        </h1>
        <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-black sm:mt-10 sm:text-lg">
          Log your commute, meals, energy use, and travel. Get realistic CO₂e estimates,
          visualise your trends, and receive personalised reduction tips you can actually follow.
        </p>
        <div className="mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:w-auto sm:flex-row sm:items-center sm:gap-4">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="rounded-[0.65rem] bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 sm:px-6 sm:text-base"
          >
            {user ? "Continue to dashboard" : "Create a free account"}
          </Link>
          <Link
            href="/calculator"
            className="rounded-[0.65rem] border border-zinc-700 bg-white px-5 py-3 text-sm font-bold text-black transition hover:bg-zinc-50 sm:px-6 sm:text-base"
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
