import Link from "next/link";
import Logo from "./Logo";
import { services } from "@/lib/services-data";
import ThemeControl from "./ThemeControl";

export default function Header() {
  return (
    <header className="site-header sticky top-0 z-50 border-b border-line backdrop-blur-xl">
      <div className="mx-auto flex h-[70px] max-w-7xl items-center justify-between gap-5 px-5 sm:h-[76px] sm:px-8 lg:px-12">
        <Logo variant="header" />

        <nav className="site-nav hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          <details className="group relative">
            <summary className="site-nav-link flex cursor-pointer list-none items-center gap-1.5 rounded-full px-3.5 py-2.5 text-[13px] font-medium [&::-webkit-details-marker]:hidden">
              Solutions
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="transition-transform group-open:rotate-180">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            <div className="site-dropdown absolute left-0 top-[calc(100%+12px)] flex min-w-[270px] flex-col gap-0.5 rounded-[18px] border border-line bg-white p-2.5 shadow-[0_24px_60px_-24px_rgba(15,28,50,.28)]">
              {services.map((service) => (
                <Link key={service.slug} href={`/services/${service.slug}`} className="rounded-xl px-3.5 py-2.5 text-[13px] font-medium text-navy transition-colors duration-150 hover:bg-pale hover:text-accent-dark">
                  {service.name}
                </Link>
              ))}
            </div>
          </details>
          <Link href="/portfolio" className="site-nav-link rounded-full px-3.5 py-2.5 text-[13px] font-medium">Selected work</Link>
          <Link href="/#process" className="site-nav-link rounded-full px-3.5 py-2.5 text-[13px] font-medium">Our approach</Link>
          <Link href="/about" className="site-nav-link rounded-full px-3.5 py-2.5 text-[13px] font-medium">About</Link>
          <Link href="/blog" className="site-nav-link rounded-full px-3.5 py-2.5 text-[13px] font-medium">Journal</Link>
        </nav>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <ThemeControl compact />
          <Link href="/login" className="site-header-login hidden px-2 py-2 text-[13px] font-semibold sm:block">Client login</Link>
          <Link href="/contact" className="site-header-cta hidden min-h-10 items-center gap-2 rounded-full px-4 text-[12px] font-semibold text-white lg:inline-flex">Start a project <span aria-hidden="true">→</span></Link>

          <details className="group relative lg:hidden">
            <summary aria-label="Open menu" className="site-menu-trigger flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border [&::-webkit-details-marker]:hidden">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px] fill-none stroke-current" strokeWidth="1.8" strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </summary>
            <div className="site-mobile-menu fixed inset-x-0 top-[70px] bottom-0 z-40 overflow-y-auto border-t border-line bg-white px-5 pb-10 pt-5 shadow-2xl sm:top-[76px] sm:px-8">
              <div className="mx-auto max-w-2xl">
                <div className="mb-4 grid grid-cols-2 gap-2">
                  <Link href="/portfolio" className="site-mobile-tile"><span>Selected work</span><span aria-hidden="true">→</span></Link>
                  <Link href="/#process" className="site-mobile-tile"><span>Our approach</span><span aria-hidden="true">→</span></Link>
                  <Link href="/about" className="site-mobile-tile"><span>About Meridian</span><span aria-hidden="true">→</span></Link>
                  <Link href="/blog" className="site-mobile-tile"><span>Journal</span><span aria-hidden="true">→</span></Link>
                </div>
                <div className="mb-3 flex items-center justify-between border-b border-line pb-2"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-gray">Solutions</p><Link href="/services" className="text-xs font-semibold text-accent">All services →</Link></div>
                <div className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                  {services.filter((service) => !service.comingSoon).map((service) => (
                    <Link key={service.slug} href={`/services/${service.slug}`} className="site-mobile-link">{service.name}<span aria-hidden="true">→</span></Link>
                  ))}
                </div>
                <div className="mt-5 grid grid-cols-2 gap-2 border-t border-line pt-4">
                  <Link href="/faq" className="site-mobile-tile"><span>Help &amp; FAQs</span><span aria-hidden="true">→</span></Link>
                  <Link href="/assistant" className="site-mobile-tile"><span>AI assistance</span><span aria-hidden="true">→</span></Link>
                </div>
                <Link href="/contact" className="site-header-cta mt-5 flex min-h-12 items-center justify-center gap-2 rounded-full text-sm font-semibold text-white">Start a project <span aria-hidden="true">→</span></Link>
              </div>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
