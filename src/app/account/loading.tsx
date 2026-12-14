export default function AccountLoading() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="px-3 pt-3 md:px-6 md:pt-4">
        <div className="qisma-glass-nav mx-auto h-16 max-w-[1120px] animate-pulse rounded-[22px] md:rounded-full" />
      </div>

      <main className="mx-auto flex w-full max-w-[920px] flex-1 flex-col gap-6 px-4 pt-6 pb-16 md:px-6 md:pt-8">
        <div className="qisma-glass-card h-36 animate-pulse rounded-(--qisma-radius-lg)" />
        <div className="qisma-glass-card h-64 animate-pulse rounded-(--qisma-radius-lg)" />
      </main>
    </div>
  );
}
