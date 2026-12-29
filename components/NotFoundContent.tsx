import Link from "next/link";
import MeridianMark from "@/components/brand/MeridianMark";

type NotFoundContentProps = {
  title?: string;
  message?: string;
  homeHref?: string;
  homeLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
};

export default function NotFoundContent({
  title = "That page does not exist.",
  message = "The link may be outdated, or the page may have moved. Let's get you back on track.",
  homeHref = "/",
  homeLabel = "Back to Meridian",
  secondaryHref = "/contact",
  secondaryLabel = "Contact our team",
}: NotFoundContentProps) {
  return (
    <section className="relative isolate overflow-hidden bg-white text-navy">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-1/2 hidden -translate-y-1/2 select-none opacity-[0.075] lg:block">
        <MeridianMark size={430} />
      </div>
      <div className="relative mx-auto grid min-h-[62vh] max-w-6xl items-center gap-10 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(250px,.7fr)] lg:py-24">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-line bg-pale px-3.5 py-2 text-xs font-semibold">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            <span className="text-navy">404</span>
            <span className="text-gray">Page not found</span>
          </div>
          <h1 className="mt-6 max-w-2xl font-serif text-[clamp(2.6rem,7vw,4.75rem)] leading-[.98] tracking-[-0.035em]">{title}</h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-gray sm:text-lg">{message}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={homeHref} className="inline-flex min-h-12 items-center justify-center rounded-full bg-navy px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
              {homeLabel}
            </Link>
            <Link href={secondaryHref} className="inline-flex min-h-12 items-center justify-center rounded-full border border-line bg-white px-6 py-3 text-sm font-semibold text-navy transition hover:bg-pale focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">
              {secondaryLabel}
            </Link>
          </div>
          <nav className="mt-9 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-gray" aria-label="Helpful links">
            <Link href="/services" className="underline underline-offset-4 transition hover:text-navy">Services</Link>
            <Link href="/portfolio" className="underline underline-offset-4 transition hover:text-navy">Our work</Link>
            <Link href="/blog" className="underline underline-offset-4 transition hover:text-navy">Insights</Link>
          </nav>
        </div>
        <div aria-hidden="true" className="relative hidden min-h-[300px] items-center justify-center lg:flex">
          <div className="absolute h-64 w-64 rounded-full border border-line" />
          <div className="absolute h-48 w-48 rounded-full border border-line" />
          <div className="relative flex items-center gap-5 rounded-[28px] border border-line bg-pale/80 px-7 py-6 shadow-sm">
            <MeridianMark size={66} />
            <span className="font-sans text-[clamp(3.5rem,7vw,5.5rem)] font-semibold leading-none tracking-[-0.08em] text-navy">404</span>
          </div>
          <span className="absolute bottom-5 text-[10px] font-semibold uppercase tracking-[0.2em] text-gray">Meridian Solutions</span>
        </div>
      </div>
    </section>
  );
}
