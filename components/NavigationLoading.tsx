export default function NavigationLoading({ area }: { area: string }) {
  return <section aria-busy="true" aria-label={`Loading ${area}`} className="mx-auto w-full max-w-7xl px-5 py-7 sm:px-8">
    <p role="status" aria-live="polite" className="sr-only">Loading {area}</p>
    <div aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
      <div className="h-3 w-28 rounded bg-slate-200" />
      <div className="mt-4 h-9 w-2/3 max-w-md rounded bg-slate-200" />
      <div className="mt-3 h-4 w-full max-w-2xl rounded bg-slate-100" />
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => <div key={item} className="min-h-36 rounded-2xl border border-line bg-white p-5">
          <div className="h-4 w-2/5 rounded bg-slate-200" />
          <div className="mt-5 h-3 w-full rounded bg-slate-100" />
          <div className="mt-3 h-3 w-4/5 rounded bg-slate-100" />
        </div>)}
      </div>
    </div>
  </section>;
}
