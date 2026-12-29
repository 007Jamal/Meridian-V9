import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import Link from "next/link";
import { publicContentPage, publicContentWindow } from "@/lib/public-content-pagination";

const conceptProject = {
  slug: "carepath",
  title: "CarePath: Clinic Booking System",
  desc: "A concept design for a modern appointment booking and patient management platform for small clinics.",
  type: "Concept · SaaS",
  tag: "Concept Project",
};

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

export default async function PortfolioPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = publicContentPage((await searchParams).page);
  const window = publicContentWindow(page, pageSize, 1);
  const result = await getPublishedProjects(window.start, window.queryEnd);

  const projects = [
    ...(page === 1 ? [conceptProject] : []),
    ...(result?.projects ?? []).filter((project) => project.slug !== conceptProject.slug).map((project) => ({
      slug: project.slug,
      title: project.title,
      desc: project.summary || "A Meridian Solutions project.",
      type: project.project_type,
      tag: project.project_type === "concept" ? "Concept Project" : "Published Project",
    })),
  ];

  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <Link href="/" className="mb-8 inline-flex text-sm font-semibold text-accent hover:underline">← Back to home</Link>
      <div className="mb-14 max-w-[640px]">
        <p className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent"><span className="inline-block h-px w-4 bg-accent" /> Our Work</p>
        <h1 className="font-serif text-[38px] leading-[1.15] text-navy">A look at what <em className="italic text-accent">we build.</em></h1>
        <p className="mt-3.5 text-[16.5px] text-gray">A mix of delivered client projects and concept work that shows what we're capable of.</p>
      </div>
      {result === null && <p role="alert" className="mb-6 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-sm leading-7 text-navy">Published client projects are temporarily unavailable. Only the clearly labelled concept work is shown where applicable.</p>}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {projects.map((p) => (
          <Link key={p.slug} href={`/portfolio/${p.slug}`} className="group block overflow-hidden rounded-card border border-line bg-white transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-18px_rgba(20,43,79,0.22)]">
            <div className="relative flex h-[170px] items-center justify-center bg-gradient-to-br from-pale to-sky">
              <span className="absolute left-3 top-3 rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-accent">{p.tag}</span>
              <div className="w-[78%] rounded-lg border border-line bg-white p-3 shadow-md"><div className="mb-1.5 h-1.5 w-3/5 rounded bg-pale" /><div className="mb-1.5 h-1.5 w-full rounded bg-pale" /><div className="h-1.5 w-2/5 rounded bg-pale" /></div>
            </div>
            <div className="p-5"><h4 className="mb-1.5 text-base font-semibold text-navy">{p.title}</h4><p className="text-[13.5px] text-gray">{p.desc}</p><span className="mt-3 inline-block text-[11.5px] font-semibold uppercase tracking-wide text-accent">{p.type}</span><span className="mt-3 block text-[12.5px] font-semibold text-accent opacity-0 transition group-hover:opacity-100">View project →</span></div>
          </Link>
        ))}
      </div>
      {result !== null && page > 1 && projects.length === 0 && <div className="mt-6 rounded-2xl border border-line bg-white p-7 text-center"><p className="text-sm text-gray">There are no projects on this page.</p><Link href="/portfolio" className="mt-4 inline-flex font-semibold text-accent hover:underline">Browse the portfolio</Link></div>}
      {result !== null && (page > 1 || result.hasMore) && <nav aria-label="Portfolio pages" className="mt-10 flex items-center justify-between gap-4"><div>{page > 1 ? <Link href={page === 2 ? "/portfolio" : `/portfolio?page=${page - 1}`} className="rounded-full border border-line px-5 py-3 text-sm font-semibold text-navy">← Previous projects</Link> : <span/>}</div><span className="text-sm text-gray">Page {page}</span><div>{result.hasMore ? <Link href={`/portfolio?page=${page + 1}`} className="rounded-full border border-line px-5 py-3 text-sm font-semibold text-navy">More projects →</Link> : <span/>}</div></nav>}
    </section>
  );
}
