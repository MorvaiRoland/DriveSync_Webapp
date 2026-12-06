export default function Loading() {
  return (
    <div
      aria-busy="true"
      aria-label="Az oldal betöltése"
      className="min-h-screen bg-[#080808] px-3 pb-32 pt-4 sm:px-6 sm:pt-6"
    >
      <div className="mx-auto max-w-7xl">
        <div className="h-[4.25rem] animate-pulse rounded-[1.5rem] border border-white/10 bg-[#151515]" />
        <main className="mt-6 space-y-5">
          <div className="h-10 w-56 animate-pulse rounded-xl bg-white/[0.06]" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-36 animate-pulse rounded-2xl border border-white/10 bg-[#151515]"
              />
            ))}
          </div>
          <div className="h-72 animate-pulse rounded-[1.6rem] border border-white/10 bg-[#151515]" />
        </main>
      </div>
      <span className="sr-only" role="status">Betöltés folyamatban</span>
    </div>
  )
}
