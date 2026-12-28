import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { unstable_cache } from "next/cache";
import { createPublicClient } from "@/lib/supabase/public";
import { absoluteUrl, SITE_NAME } from "@/lib/seo";

type BlogPost = {
  title: string;
  slug: string;
  excerpt: string | null;
  content: string;
  cover_image_url: string | null;
  published_at: string | null;
  updated_at: string;
};

const getPost = (slug: string) => unstable_cache(
  async (): Promise<BlogPost | null> => {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from("blog_posts")
      .select("title,slug,excerpt,content,cover_image_url,published_at,updated_at")
      .eq("slug", slug)
      .eq("status", "published")
      .maybeSingle();
    return data as BlogPost | null;
  },
  ["public-blog-post", slug],
  { revalidate: 300, tags: ["public-blog-posts", `public-blog-post:${slug}`] },
)();

const getPublishedSlugs = unstable_cache(
  async () => {
    const supabase = createPublicClient();
    const { data } = await supabase.from("blog_posts").select("slug").eq("status", "published").order("slug", { ascending: true }).limit(5000);
    return data ?? [];
  },
  ["public-blog-slugs"],
  { revalidate: 300, tags: ["public-blog-posts"] },
);

export const revalidate = 300;

export async function generateStaticParams() {
  const data = await getPublishedSlugs();
  return data.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) return { title: SITE_NAME, robots: { index: false, follow: false } };

  return {
    title: `${post.title} | Meridian Solutions`,
    description: post.excerpt || post.content.slice(0, 160),
    alternates: { canonical: `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      url: absoluteUrl(`/blog/${post.slug}`),
      title: post.title,
      description: post.excerpt || post.content.slice(0, 160),
      siteName: SITE_NAME,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      images: post.cover_image_url ? [{ url: post.cover_image_url }] : undefined,
    },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(slug);
  if (!post) { notFound(); return null; }

  const pageUrl = absoluteUrl(`/blog/${post.slug}`);
  const description = post.excerpt || post.content.slice(0, 160);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description,
    url: pageUrl,
    datePublished: post.published_at ?? undefined,
    dateModified: post.updated_at,
    publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    image: post.cover_image_url ? [post.cover_image_url] : undefined,
  };

  return (
    <article className="mx-auto max-w-3xl px-6 py-24">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "Blog", item: absoluteUrl("/blog") },
              { "@type": "ListItem", position: 2, name: post.title, item: pageUrl },
            ],
          }).replace(/</g, "\\u003c"),
        }}
      />
      <Link href="/blog" className="text-sm font-semibold text-accent hover:underline">← All posts</Link>
      <p className="mt-8 text-xs font-semibold uppercase tracking-[0.16em] text-accent">Meridian Notes</p>
      <h1 className="mt-3 font-serif text-[42px] leading-[1.1] text-navy">{post.title}</h1>
      {post.published_at ? <time dateTime={post.published_at} className="mt-4 block text-xs text-gray">{new Date(post.published_at).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}</time> : null}
      {post.excerpt ? <p className="mt-6 text-lg leading-8 text-gray">{post.excerpt}</p> : null}
      {post.cover_image_url ? <Image src={post.cover_image_url} alt="" width={1600} height={900} sizes="(max-width: 768px) 100vw, 768px" className="mt-10 aspect-video w-full rounded-2xl border border-line object-cover" /> : null}
      <div className="mt-10 whitespace-pre-wrap text-[16px] leading-8 text-ink">{post.content}</div>
    </article>
  );
}
