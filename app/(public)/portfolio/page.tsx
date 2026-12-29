import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { createPageMetadata } from "@/lib/seo";
import { createPublicClient } from "@/lib/supabase/public";
import Link from "next/link";
import ConceptShowcase from "@/components/portfolio/ConceptShowcase";
import { publicContentPage, publicContentWindow } from "@/lib/public-content-pagination";

const conceptProject = { slug: "carepath" };

export const metadata: Metadata = createPageMetadata("/portfolio");
export const revalidate = 300;
const pageSize = 12;

const getPublishedProjects = unstable_cache(
  async (start: number, queryEnd: number) => {
    try {
      const supabase = createPublicClient();
      const { data, error } = await supabase
        .from("portfolio_projects")
        .select("slug,title,summary,project_type,featured,display_order")
        .eq("status", "published")
        .order("featured", { ascending: false })
        .order("display_order", { ascending: true })
        .order("slug", { ascending: true })
        .range(start, queryEnd);
      if (error || !data) return null;
      const visibleCount = queryEnd - start;
      return { projects: data.slice(0, visibleCount), hasMore: data.length > visibleCount };
    } catch {
      return null;
    }
  },
  ["public-portfolio-projects"],
  { revalidate: 300, tags: ["public-portfolio-projects"] },
);

function label(value: string) {
  return value.replaceAll("_", " ").replace(/\b\w/g, (character) => character.toUpperCase());
}

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = publicContentPage((await searchParams).page);
  const window = publicContentWindow(page, pageSize, 1);
  const result = await getPublishedProjects(window.start, window.queryEnd);
  const projects = (result?.projects ?? []).filter((project) => project.slug !== conceptProject.slug);

  return (
    <div className="public-page-shell">
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <div>
            <p className="public-eyebrow"><span /> The portfolio</p>
            <h1 className="public-page-title">A considered first look at <em>what we can make.</em></h1>
            <p className="public-page-lede">Explore responsive product directions and published work. Concept studies are labeled as concepts; published projects are shown separately.</p>
          </div>
          <div className="service-index-card portfolio-index-card"><p className="public-eyebrow">A note on this work</p><p className="mt-3 text-sm leading-6 text-gray">Every concept is a visual exploration. We don’t present concept work as a launched client project.</p><Link href="/contact" className="public-text-link">Start a project <span aria-hidden="true">→</span></Link></div>
        </div>
      </section>
      {page === 1 ? <section className="home-work-section px-5 py-14 sm:px-8 sm:py-16 lg:px-12"><div className="mx-auto max-w-7xl"><div className="mb-7"><p className="public-eyebrow">Design concepts</p><h2 className="mt-2 font-serif text-3xl tracking-[-.03em] text-navy sm:text-4xl">Three different kinds of digital experience.</h2></div><ConceptShowcase /></div></section> : null}
      <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16 lg:px-12">
        <div className="mb-7 flex items-end justify-between gap-4 border-b border-line pb-4"><div><p className="public-eyebrow">Published work</p><h2 className="mt-2 font-serif text-3xl tracking-[-.03em] text-navy sm:text-4xl">Work with a real client behind it.</h2></div><Link href="/contact" className="public-text-link hidden sm:inline-flex">Build with us <span aria-hidden="true">→</span></Link></div>
        {result === null ? (
          <p role="alert" className="rounded-[18px] border border-amber-300 bg-amber-50 p-5 text-sm leading-7 text-navy">Published client projects are temporarily unavailable. The concept studies above remain clearly labeled.</p>
        ) : projects.length ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {projects.map((project) => (
              <Link key={project.slug} href={`/portfolio/${project.slug}`} className="public-project-card group rounded-[20px] border p-5 sm:p-6">
                <div className="mb-8 flex items-start justify-between"><span className="grid h-9 w-9 place-items-center rounded-full bg-pale text-accent"><span className="font-serif text-sm">M</span></span><span className="text-[9px] font-semibold uppercase tracking-[.15em] text-gray">{label(project.project_type)}</span></div>
                <h3 className="font-serif text-2xl leading-tight tracking-[-.025em] text-navy">{project.title}</h3>
                <p className="mt-2 min-h-[48px] text-sm leading-6 text-gray">{project.summary || "A Meridian Solutions project."}</p>
                <span className="public-text-link mt-5 inline-flex text-xs font-semibold">View project <span className="ml-2" aria-hidden="true">→</span></span>
              </Link>
            ))}
          </div>
        ) : page > 1 ? (
          <div className="rounded-[18px] border border-line bg-white p-7 text-center"><p className="text-sm text-gray">There are no published projects on this page.</p><Link href="/portfolio" className="public-text-link mt-4 inline-flex">Browse the portfolio <span aria-hidden="true">→</span></Link></div>
        ) : (
          <div className="rounded-[18px] border border-line bg-white p-6 sm:p-8"><p className="max-w-xl text-sm leading-6 text-gray">More client work will appear here as projects are approved for publication. For now, browse the clearly labeled concept studies above.</p></div>
        )}
        {result !== null && (page > 1 || result.hasMore) && <nav aria-label="Portfolio pages" className="mt-8 flex items-center justify-between gap-4"><div>{page > 1 ? <Link href={page === 2 ? "/portfolio" : `/portfolio?page=${page - 1}`} className="public-outline-link inline-flex rounded-full border px-4 py-2.5 text-xs font-semibold">← Previous projects</Link> : <span />}</div><span className="text-xs text-gray">Page {page}</span><div>{result.hasMore ? <Link href={`/portfolio?page=${page + 1}`} className="public-outline-link inline-flex rounded-full border px-4 py-2.5 text-xs font-semibold">More projects →</Link> : <span />}</div></nav>}
      </section>
    </div>
  );
}
