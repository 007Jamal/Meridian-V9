import type { MetadataRoute } from "next";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { services } from "@/lib/services-data";
import { absoluteUrl } from "@/lib/seo";

const publicPages = ["/", "/services", "/portfolio", "/about", "/blog", "/contact", "/privacy", "/terms"];

async function getPublishedContent() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return { posts: [], projects: [] };

  const supabase = createSupabaseClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const [{ data: posts }, { data: projects }] = await Promise.all([
    supabase.from("blog_posts").select("slug,updated_at,published_at").eq("status", "published"),
    supabase.from("portfolio_projects").select("slug,updated_at,published_at").eq("status", "published"),
  ]);

  return { posts: posts ?? [], projects: projects ?? [] };
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const { posts, projects } = await getPublishedContent();

  return [
    ...publicPages.map((path) => ({
      url: absoluteUrl(path),
      lastModified: now,
      changeFrequency: path === "/blog" ? "weekly" as const : "monthly" as const,
      priority: path === "/" ? 1 : 0.7,
    })),
    ...services.filter((service) => !service.comingSoon).map((service) => ({
      url: absoluteUrl(`/services/${service.slug}`),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    ...projects.map((project) => ({
      url: absoluteUrl(`/portfolio/${project.slug}`),
      lastModified: project.updated_at ? new Date(project.updated_at) : project.published_at ? new Date(project.published_at) : now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...posts.map((post) => ({
      url: absoluteUrl(`/blog/${post.slug}`),
      lastModified: post.updated_at ? new Date(post.updated_at) : post.published_at ? new Date(post.published_at) : now,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
  ];
}
