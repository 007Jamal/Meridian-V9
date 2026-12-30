import BrandLogo from "@/components/brand/BrandLogo";

type LoadingVariant = "screen" | "public" | "portal" | "admin";

function Block({ className }: { className: string }) {
  return <div aria-hidden="true" className={`brand-skeleton rounded-lg ${className}`} />;
}

function StatCards({ count = 3 }: { count?: number }) {
  return (
    <div className={`grid gap-3 sm:gap-4 ${count === 4 ? "grid-cols-2 xl:grid-cols-4" : "grid-cols-1 sm:grid-cols-3"}`}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} aria-hidden="true" className="rounded-2xl border border-line bg-white p-4 sm:p-5">
          <Block className="h-3 w-20" />
          <Block className="mt-4 h-7 w-24" />
          <Block className="mt-3 h-2.5 w-32 max-w-full" />
        </div>
      ))}
    </div>
  );
}

function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="overflow-hidden rounded-2xl border border-line bg-white">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-3 border-b border-line px-4 py-4 last:border-0 sm:px-5">
          <Block className="h-9 w-9 shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1">
            <Block className="h-3.5 w-2/5 max-w-52" />
            <Block className="mt-2.5 h-2.5 w-3/5 max-w-72" />
          </div>
          <Block className="hidden h-6 w-16 rounded-full sm:block" />
        </div>
      ))}
    </div>
  );
}

function PageHeading() {
  return (
    <div aria-hidden="true" className="mb-7">
      <Block className="h-3 w-24" />
      <Block className="mt-4 h-9 w-3/5 max-w-md" />
      <Block className="mt-3 h-3 w-full max-w-xl" />
    </div>
  );
}

export default function NavigationLoading({ area, variant = "portal" }: { area: string; variant?: LoadingVariant }) {
  if (variant === "screen") {
    return (
      <main aria-busy="true" aria-label={`Loading ${area}`} className="flex min-h-[78vh] flex-col items-center justify-center px-5 py-16">
        <p role="status" aria-live="polite" className="sr-only">Loading {area}</p>
        <div className="brand-loader-mark"><BrandLogo href={null} size="standard" /></div>
        <div aria-hidden="true" className="brand-progress mt-8 w-48" />
        <div aria-hidden="true" className="mt-12 w-full max-w-4xl">
          <Block className="mx-auto h-3 w-28" />
          <Block className="mx-auto mt-5 h-10 w-4/5 max-w-2xl" />
          <Block className="mx-auto mt-3 h-3 w-full max-w-xl" />
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((item) => <Block key={item} className="h-32 rounded-2xl" />)}
          </div>
        </div>
      </main>
    );
  }

  return (
    <section aria-busy="true" aria-label={`Loading ${area}`} className={`mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8 ${variant === "public" ? "max-w-6xl" : ""}`}>
      <p role="status" aria-live="polite" className="sr-only">Loading {area}</p>
      <div aria-hidden="true" className="brand-progress mb-7 w-full" />
      {variant === "public" ? (
        <>
          <div className="py-10 sm:py-16">
            <Block className="h-3 w-32" />
            <Block className="mt-5 h-12 w-4/5 max-w-3xl sm:h-16" />
            <Block className="mt-3 h-12 w-3/5 max-w-xl sm:h-16" />
            <Block className="mt-5 h-3 w-full max-w-xl" />
            <Block className="mt-3 h-3 w-4/5 max-w-lg" />
            <div className="mt-8 flex gap-3"><Block className="h-11 w-32 rounded-full" /><Block className="h-11 w-28 rounded-full" /></div>
          </div>
          <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((item) => <Block key={item} className="h-48 rounded-2xl sm:h-60" />)}</div>
        </>
      ) : (
        <>
          <PageHeading />
          <StatCards count={variant === "portal" ? 4 : 3} />
          <div className="mt-6 grid gap-5 xl:grid-cols-[1.35fr_.85fr]">
            <div><Block className="mb-3 h-4 w-40" /><ListSkeleton rows={variant === "admin" ? 5 : 4} /></div>
            <div><Block className="mb-3 h-4 w-32" /><ListSkeleton rows={3} /></div>
          </div>
        </>
      )}
    </section>
  );
}
