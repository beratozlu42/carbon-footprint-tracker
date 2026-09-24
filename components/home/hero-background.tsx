export default function HeroBackground() {
  return (
    <>
      <div className="absolute inset-0 -z-10 bg-gradient-to-br from-emerald-50 via-white to-teal-50" />
      <div
        className="absolute -top-40 -right-32 h-96 w-96 rounded-full bg-emerald-200/40 blur-3xl -z-10"
        aria-hidden
      />
      <div
        className="absolute -bottom-40 -left-32 h-96 w-96 rounded-full bg-teal-200/40 blur-3xl -z-10"
        aria-hidden
      />
    </>
  );
}
