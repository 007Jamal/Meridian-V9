import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";

const conceptProject = {
  slug: "carepath",
  title: "CarePath: Clinic Booking System",
  summary: "A concept design for a modern appointment booking and patient management platform for small clinics.",
  description: "A concept project exploring a modern appointment booking and patient management experience for small clinics.",
  project_type: "concept",
  client_name: null as string | null,
  industry: "Healthcare",
};

type PortfolioProject = typeof conceptProject & {
  id?: string;
  published_at?: string | null;
  updated_at?: string;
  seo_title?: string | null;
  seo_description?: string | null;
};

const getProject = (slug: string) => unstable_cache(
  async (): Promise<PortfolioProject | null> => {
    if (slug === conceptProject.slug) return conceptProject;
    const supabase = createPublicClient();
    const { data } = await supabase
      .from("portfolio_projects")
      .select("id,slug,title,summary,description,project_type,client_name,industry,published_at,updated_at,seo_title,seo_description")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    return data as PortfolioProject | null;
  },
  ["public-portfolio-project", slug],
  { revalidate: 300, tags: ["public-portfolio-projects", `public-portfolio-project:${slug}`] },
)();

const getPublishedSlugs = unstable_cache(
  async () => {
    const supabase = createPublicClient();
    const { data } = await supabase.from("portfolio_projects").select("slug").eq("status", "published").order("slug", { ascending: true }).limit(5000);
    return data ?? [];
  },
  ["public-portfolio-slugs"],
  { revalidate: 300, tags: ["public-portfolio-projects"] },
);

export const revalidate = 300;

export async function generateStaticParams() {
  const data = await getPublishedSlugs();
  return [{ slug: conceptProject.slug }, ...data.map((project) => ({ slug: project.slug }))];
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) return { title: SITE_NAME, robots: { index: false, follow: false } };

  const title = project.seo_title || `${project.title} | Meridian Solutions`;
  const description = project.seo_description || project.summary || project.description || "Selected work by Meridian Solutions.";
  return {
    title,
    description,
    alternates: { canonical: project.slug === conceptProject.slug ? `/portfolio/${project.slug}` : project.slug ? `/portfolio/${project.slug}` : "/portfolio" },
    robots: { index: true, follow: true },
    openGraph: {
      type: "website",
      url: absoluteUrl(`/portfolio/${project.slug}`),
      title,
      description,
      siteName: SITE_NAME,
    },
  };
}

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

export default async function ProjectDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = await getProject(slug);
  if (!project) { notFound(); return null; }

  const isConcept = project.project_type.toLowerCase() === "concept";
  const tag = isConcept ? "Concept Project" : label(project.project_type);
  const pageUrl = absoluteUrl(`/portfolio/${project.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CreativeWork",
    name: project.title,
    description: project.description || project.summary || undefined,
    url: pageUrl,
    creator: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
  };

  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Portfolio", item: absoluteUrl("/portfolio") },
          { "@type": "ListItem", position: 2, name: project.title, item: pageUrl },
        ],
      }).replace(/</g, "\\u003c") }} />
      <Link href="/portfolio" className="text-sm font-semibold text-accent hover:underline">← All Projects</Link>
      <span className="mt-6 inline-block rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold text-accent">{tag}</span>
      <h1 className="mt-4 font-serif text-[38px] leading-[1.15] text-navy">{project.title}</h1>
      {project.industry ? <p className="mt-3 text-xs font-semibold uppercase tracking-[0.14em] text-gray">{project.industry}</p> : null}
      <p className="mt-5 text-[17px] leading-relaxed text-gray">{project.description || project.summary}</p>
      {project.client_name && !isConcept ? <p className="mt-5 text-sm text-gray">Client: {project.client_name}</p> : null}
      {isConcept ? (
        <p className="mt-5 text-sm leading-6 text-gray">This is a concept project, not a claim of delivered client work.</p>
      ) : null}
      <Link href="/contact" className="mt-10 inline-block rounded-full bg-navy px-7 py-3.5 text-[15px] font-semibold text-white transition hover:bg-accent-dark">Start a Similar Project</Link>
    </section>
  );
}
