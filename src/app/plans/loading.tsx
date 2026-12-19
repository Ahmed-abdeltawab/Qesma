export default function PlansLoading() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 pt-20 pb-28 md:px-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="qisma-glass-card h-40 animate-pulse rounded-(--qisma-radius-lg)"
          />
        ))}
      </div>
    </div>
  );
}
