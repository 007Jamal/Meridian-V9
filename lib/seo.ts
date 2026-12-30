import type { Metadata } from "next";

// Canonical production hostname. The apex domain 308-redirects to www, so every
// canonical/OG/sitemap/JSON-LD URL must use www to avoid pointing at a redirect.
export const SITE_URL = "https://www.meridiansolutions.agency";
export const SITE_NAME = "Meridian Solutions";
export const DEFAULT_TITLE = "Custom Software & Digital Solutions";
export const DEFAULT_DESCRIPTION =
  "Meridian Solutions builds custom software, SaaS products, MVPs, ecommerce platforms and websites for businesses and teams.";

const publicRoutes: Record<string, { title: string; description: string }> = {
  "/": {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  },
  "/services": {
    title: "Software Development Services",
    description:
      "Explore custom software development, SaaS, MVPs, ecommerce, websites, hosting, maintenance and technology consultations.",
  },
  "/portfolio": {
    title: "Our Work",
    description:
      "Explore selected Meridian Solutions projects, concepts and case studies across software, web and digital products.",
  },
  "/about": {
    title: "About Meridian Solutions",
    description:
      "Learn about Meridian Solutions, our delivery approach, people and the way we turn ideas into working digital solutions.",
  },
  "/blog": {
    title: "Meridian Solutions Blog",
    description:
      "Insights on software development, SaaS, ecommerce, websites, technology and building digital products.",
  },
  "/faq": {
    title: "Frequently Asked Questions",
    description: "Answers about Meridian Solutions services, project delivery, pricing, support and client security.",
  },
  "/assistant": {
    title: "AI Assistance and Human Support",
    description: "Find Meridian Solutions information and contact the team while AI assistance is being prepared.",
  },
  "/contact": {
    title: "Start a Project",
    description:
      "Tell Meridian Solutions what you are building, what you need and where you want to go next.",
  },
  "/consultation": {
    title: "Request a Consultation",
    description: "Prepare a consultation request with Meridian Solutions and share a preferred time for availability review.",
  },
  "/privacy": {
    title: "Privacy Policy",
    description: "Meridian Solutions privacy policy and information about how personal data is handled.",
  },
  "/terms": {
    title: "Terms of Service",
    description: "Meridian Solutions terms governing use of our website and services.",
  },
};

export function absoluteUrl(path: string) {
  const base = new URL(SITE_URL);
  const url = new URL(path, base);
  if (url.origin !== base.origin) throw new TypeError("SEO URLs must stay on the Meridian site origin.");
  return url.toString();
}

export function createPageMetadata(path: string, overrides: Partial<Metadata> = {}): Metadata {
  const route = publicRoutes[path] ?? {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
  };
  const title = overrides.title ?? route.title;
  const description = overrides.description ?? route.description;

  return {
    title,
    description,
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: path,
      ...(overrides.alternates ?? {}),
    },
    robots: {
      index: true,
      follow: true,
      ...(typeof overrides.robots === "object" ? overrides.robots : {}),
    },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      url: absoluteUrl(path),
      title: typeof title === "string" ? title : route.title,
      description,
      locale: "en_GB",
      ...(overrides.openGraph ?? {}),
    },
    twitter: {
      card: "summary_large_image",
      title: typeof title === "string" ? title : route.title,
      description,
      ...(overrides.twitter ?? {}),
    },
    ...overrides,
  };
}

export const protectedMetadata: Metadata = {
  robots: { index: false, follow: false },
};
