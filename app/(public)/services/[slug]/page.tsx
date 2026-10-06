import Link from "next/link";
import { notFound } from "next/navigation";
import { services } from "@/lib/services-data";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = services.find((s) => s.slug === slug);
  if (!service) return { title: SITE_NAME };
  return {
    title: `${service.name} | Meridian Solutions`,
    description: service.description,
    alternates: { canonical: `/services/${service.slug}` },
    robots: { index: !service.comingSoon, follow: true },
    openGraph: {
      type: "website",
      url: absoluteUrl(`/services/${service.slug}`),
      title: `${service.name} | Meridian Solutions`,
      description: service.description,
      siteName: SITE_NAME,
    },
  };
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const service = services.find((s) => s.slug === slug);
  if (!service) { notFound(); return null; }

  const contactHref = `/contact?service=${encodeURIComponent(service.contactValue)}`;
  const pageUrl = absoluteUrl(`/services/${service.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description,
    provider: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    url: pageUrl,
  };

  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Solutions", item: absoluteUrl("/services") },
          { "@type": "ListItem", position: 2, name: service.name, item: pageUrl },
        ],
      }).replace(/</g, "\\u003c") }} />
      <Link href="/services" className="text-sm font-semibold text-accent hover:underline">
        ← All Solutions
      </Link>

      {service.comingSoon && (
        <span className="mt-6 inline-block rounded-full bg-navy px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white">
          Coming Soon
        </span>
      )}

      <h1 className="mt-4 font-serif text-[40px] leading-[1.15] text-navy">{service.name}</h1>
      <p className="mt-5 text-[17px] leading-relaxed text-gray">{service.description}</p>

      {!service.comingSoon && (
        <div className="mt-10 flex flex-wrap gap-3">
          <Link
            href={contactHref}
            className="rounded-full bg-navy px-7 py-3.5 text-[15px] font-semibold text-white transition hover:bg-accent-dark"
          >
            Start a Project
          </Link>
          <Link
            href="/contact?service=Strategy%20%2F%20Tech%20Consultation"
            className="rounded-full border border-line px-7 py-3.5 text-[15px] font-semibold text-navy transition hover:border-accent hover:text-accent-dark"
          >
            Book a Consultation
          </Link>
        </div>
      )}

      {service.comingSoon && (
        <p className="mt-10 text-sm text-gray">
          Not available yet. Want to be first in line once this launches?{" "}
          <Link href="/contact" className="font-semibold text-accent hover:underline">
            Get in touch
          </Link>{" "}
          and we'll reach out when it's ready.
        </p>
      )}
    </section>
  );
}
