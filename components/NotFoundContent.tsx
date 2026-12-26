import Link from "next/link";
import DotBlob from "@/components/DotBlob";

type NotFoundContentProps = {
  title?: string;
  message?: string;
};

/**
 * Shared 404 body.
 *
 * The surrounding chrome is supplied by whichever layout wraps it:
 *  - unmatched URLs      -> app/not-found.tsx adds Header + Footer
 *  - (public) routes      -> app/(public)/layout.tsx adds Header + Footer
 *  - /portal routes       -> app/portal/layout.tsx adds PortalShell
 *  - /admin routes        -> app/admin/layout.tsx (auth backstop)
 *
 * Keeping the body layout-agnostic is what prevents a doubled header/footer when
 * `notFound()` bubbles up from inside a route group.
 */
export default function NotFoundContent({
  title = "That page does not exist.",
  message = "The link may be outdated, or the page may have moved. Let's get you back on track.",
}: NotFoundContentProps) {
  return (
    <section className="relative overflow-hidden bg-white">
      <div className="pointer-events-none absolute inset-0 opacity-60" aria-hidden="true">
        <DotBlob size={260} className="right-[-40px] top-[-70px] opacity-30" />
        <DotBlob size={180} className="bottom-[-50px] left-[-40px] opacity-20" />
      </div>
      <div className="relative mx-auto flex min-h-[62vh] max-w-3xl flex-col items-start justify-center px-6 py-24">
        <p className="text-[13px] font-semibold uppercase tracking-[0.16em] text-accent">Error 404</p>
        <h1 className="mt-3 font-serif text-[42px] leading-[1.05] text-navy sm:text-5xl">{title}</h1>
        <p className="mt-5 max-w-xl text-[16px] leading-7 text-gray">{message}</p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link
            href="/"
            className="rounded-full bg-navy px-7 py-3.5 text-sm font-semibold text-white transition hover:bg-accent-dark"
          >
            Back to home
          </Link>
          <Link
            href="/contact"
            className="rounded-full border border-line px-7 py-3.5 text-sm font-semibold text-navy transition hover:bg-pale"
          >
            Contact Meridian
          </Link>
        </div>
        <nav className="mt-10 flex flex-wrap gap-x-5 gap-y-2 text-xs font-semibold text-gray" aria-label="Helpful links">
          <Link href="/services" className="underline underline-offset-4 transition hover:text-navy">Services</Link>
          <Link href="/portfolio" className="underline underline-offset-4 transition hover:text-navy">Our work</Link>
          <Link href="/blog" className="underline underline-offset-4 transition hover:text-navy">Blog</Link>
          <Link href="/login" className="underline underline-offset-4 transition hover:text-navy">Client portal</Link>
        </nav>
      </div>
    </section>
  );
}
