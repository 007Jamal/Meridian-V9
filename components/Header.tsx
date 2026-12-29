import Link from "next/link";
import Logo from "./Logo";
import { services } from "@/lib/services-data";
import ThemeControl from "./ThemeControl";

const navLinks = [
  { href: "/portfolio", label: "Portfolio" },
  { href: "/blog", label: "Blog" },
  { href: "/faq", label: "FAQ" },
  { href: "/assistant", label: "AI assistance" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export default function Header() {
  return (
    <header className="site-header sticky top-0 z-50 border-b border-line bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex h-[78px] max-w-6xl items-center justify-between gap-6 px-6">
        <Logo variant="header" />

        <nav className="hidden items-center gap-1.5 rounded-full bg-pale p-1.5 lg:flex" aria-label="Primary navigation">
          <details className="group relative">
            <summary className="flex cursor-pointer list-none items-center gap-1.5 rounded-full px-4 py-2.5 text-sm font-medium text-navy transition hover:bg-white hover:text-accent-dark [&::-webkit-details-marker]:hidden">
              Solutions
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true" className="transition-transform group-open:rotate-180">
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            <div className="site-dropdown absolute left-0 top-[calc(100%+12px)] flex min-w-[260px] flex-col gap-0.5 rounded-2xl border border-line bg-white p-2.5 shadow-2xl">
              {services.map((service) => (
                <Link key={service.slug} href={`/services/${service.slug}`} className="rounded-lg px-3.5 py-2.5 text-sm font-medium text-navy transition hover:bg-pale hover:text-accent-dark">
                  {service.name}
                </Link>
              ))}
            </div>
          </details>
          {navLinks.map((link) => (
            <Link key={link.href} href={link.href} className="rounded-full px-4 py-2.5 text-sm font-medium text-navy transition hover:bg-white hover:text-accent-dark">
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-4">
          <ThemeControl compact />
          <Link href="/login" className="hidden text-sm font-semibold text-navy sm:block">Log In</Link>
          <Link href="/contact" className="hidden rounded-full bg-navy px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-dark lg:block">Start a Project</Link>

          <details className="group relative lg:hidden">
            <summary aria-label="Open menu" className="flex h-9 w-9 cursor-pointer list-none flex-col items-center justify-center gap-1.5 rounded-lg [&::-webkit-details-marker]:hidden">
              <span className="h-0.5 w-6 rounded bg-navy transition group-open:translate-y-2" />
              <span className="h-0.5 w-6 rounded bg-navy transition group-open:opacity-0" />
              <span className="h-0.5 w-6 rounded bg-navy transition group-open:-translate-y-2" />
            </summary>
            <div className="site-mobile-menu fixed inset-x-0 top-[78px] bottom-0 z-40 overflow-y-auto bg-white p-8 shadow-xl">
              <div className="mb-2">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray">Solutions</p>
                <div className="flex flex-col gap-1 pl-2">
                  {services.map((service) => (
                    <Link key={service.slug} href={`/services/${service.slug}`} className="py-2 text-sm font-medium text-navy">{service.name}</Link>
                  ))}
                </div>
              </div>
              {navLinks.map((link) => (
                <Link key={link.href} href={link.href} className="block border-t border-line py-4 text-base font-medium text-navy">{link.label}</Link>
              ))}
              <Link href="/contact" className="mt-6 block rounded-full bg-navy px-6 py-3 text-center text-sm font-semibold text-white">Start a Project</Link>
            </div>
          </details>
        </div>
      </div>
    </header>
  );
}
