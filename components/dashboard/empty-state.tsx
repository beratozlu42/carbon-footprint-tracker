export default function EmptyState({ text }: { text: string }) {
  return (
    <div className="rounded-xl border border-dashed border-zinc-200 py-10 text-center text-sm text-zinc-500">
      {text}
    </div>
  );
}