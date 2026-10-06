import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import ServiceCard from "@/components/ServiceCard";
import { services } from "@/lib/services-data";


export const metadata: Metadata = createPageMetadata("/services");

export default function ServicesPage() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <div className="mb-14 max-w-[640px]">
        <p className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
          <span className="inline-block h-px w-4 bg-accent" /> Solutions
        </p>
        <h1 className="font-serif text-[38px] leading-[1.15] text-navy">
          Everything we build, <em className="italic text-accent">in one place.</em>
        </h1>
        <p className="mt-3.5 text-[16.5px] text-gray">
          Click any solution to see exactly what's included, then start a project or book a consultation.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <ServiceCard key={s.slug} service={s} />
        ))}
      </div>
    </section>
  );
}
