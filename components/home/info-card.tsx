import React from "react"

export default function InfoCard({ title, description, icon }: { title: string; description: string; icon: string }) {
  return (
    <div className="rounded-2xl border border-zinc-200 p-6 hover:shadow-lg transition">
      <div className="text-2xl">{icon}</div>
      <h3 className="mt-4 font-semibold text-zinc-900">
        {title}
      </h3>
      <p className="mt-2 text-sm leading-6 text-zinc-600">
        {description}
      </p>
    </div>
  )
}