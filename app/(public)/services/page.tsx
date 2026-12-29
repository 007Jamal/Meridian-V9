import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";
import ServiceCard from "@/components/ServiceCard";
import { services } from "@/lib/services-data";

export const metadata: Metadata = createPageMetadata("/services");

export default function ServicesPage() {
  return (
    <div className="public-page-shell">
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <div>
            <p className="public-eyebrow"><span /> What we can build together</p>
            <h1 className="public-page-title">The right digital work, <em>for the work you do.</em></h1>
            <p className="public-page-lede">From a clear first website to a custom product, choose a starting point that fits your goals. We’ll help you shape the scope from there.</p>
          </div>
          <div className="service-index-card">
            <p className="public-eyebrow">Our capabilities</p>
            <div className="service-index-lines"><span>01 / Product &amp; software</span><span>02 / Websites &amp; commerce</span><span>03 / Support &amp; strategy</span></div>
            <Link href="/contact" className="public-text-link">Discuss a project <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-5 pb-20 sm:px-8 sm:pb-24 lg:px-12">
        <div className="mb-6 flex items-end justify-between gap-4 border-b border-line pb-4">
          <div><p className="public-eyebrow">Ways we help</p><h2 className="mt-2 font-serif text-3xl tracking-[-.03em] text-navy sm:text-4xl">Services, shaped to fit.</h2></div>
          <span className="hidden text-xs text-gray sm:block">No one-size-fits-all packages.</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((service) => <ServiceCard key={service.slug} service={service} />)}
        </div>
        <div className="service-bottom-note mt-8 flex flex-col gap-4 rounded-[20px] border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <p className="max-w-2xl text-sm leading-6 text-gray">Not sure which service fits? Start with the goal. We’ll talk through the options before you commit to a build.</p>
          <Link href="/consultation" className="public-outline-link inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border px-4 text-xs font-semibold">Book a consultation <span className="ml-2" aria-hidden="true">→</span></Link>
        </div>
      </section>
    </div>
  );
}
