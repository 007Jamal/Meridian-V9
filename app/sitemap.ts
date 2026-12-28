import type { MetadataRoute } from "next";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { services } from "@/lib/services-data";
import { absoluteUrl } from "@/lib/seo";
import { publishedSitemapItems } from "@/lib/public-sitemap-policy";

const publicPages = ["/", "/services", "/portfolio", "/about", "/blog", "/faq", "/contact", "/consultation", "/privacy", "/terms"];

async function getPublishedContent() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { posts: [], projects: [] };
  try {
    const supabase = createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
    const [{ data: posts, error: postsError }, { data: projects, error: projectsError }] = await Promise.all([
      supabase.from("blog_posts").select("slug,updated_at,published_at").eq("status", "published").order("slug").limit(5000),
      supabase.from("portfolio_projects").select("slug,updated_at,published_at").eq("status", "published").order("slug").limit(5000),
    ]);
    return {
      posts: postsError ? [] : publishedSitemapItems(posts),
      projects: projectsError ? [] : publishedSitemapItems(projects),
    };
  } catch {
    return { posts: [], projects: [] };
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { posts, projects } = await getPublishedContent();

  const entries: MetadataRoute.Sitemap = [
    ...publicPages.map((path) => ({
      url: absoluteUrl(path),
      changeFrequency: path === "/blog" ? "weekly" as const : "monthly" as const,
      priority: path === "/" ? 1 : 0.7,
    })),
    ...services.filter((service) => !service.comingSoon).map((service) => ({
      url: absoluteUrl(`/services/${service.slug}`),
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...projects.map((project) => ({
      url: absoluteUrl(`/portfolio/${project.slug}`),
      ...(project.lastModified ? { lastModified: project.lastModified } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      ...(post.lastModified ? { lastModified: post.lastModified } : {}),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
  return [...new Map(entries.map((entry) => [entry.url, entry])).values()];
}
