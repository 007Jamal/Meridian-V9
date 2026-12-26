import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { unstable_cache } from "next/cache";
import { createPageMetadata } from "@/lib/seo";
import { createPublicClient } from "@/lib/supabase/public";
import DotBlob from "@/components/DotBlob";

type BlogCard = {
  title: string;
  slug: string;
  excerpt: string | null;
  cover_image_url: string | null;
  published_at: string | null;
};

export const metadata: Metadata = createPageMetadata("/blog");
export const revalidate = 300;

const getPublishedPosts = unstable_cache(
  async (): Promise<BlogCard[]> => {
    const supabase = createPublicClient();
    const { data } = await supabase
      .from("blog_posts")
      .select("title,slug,excerpt,cover_image_url,published_at")
      .eq("status", "published")
      .order("published_at", { ascending: false });
    return (data ?? []) as BlogCard[];
  },
  ["public-blog-posts"],
  { revalidate: 300, tags: ["public-blog-posts"] },
);

function formatDate(value: string | null) {
  if (!value) return null;
  return new Date(value).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
}

export default async function BlogPage() {
  const posts = await getPublishedPosts();

  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <Link href="/" className="mb-8 inline-flex text-sm font-semibold text-accent hover:underline">← Back to home</Link>
      <div className="mx-auto mb-14 max-w-[640px] text-center">
        <p className="mb-3.5 flex items-center justify-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
          <span className="inline-block h-px w-4 bg-accent" /> Blog
        </p>
        <h1 className="font-serif text-[38px] leading-[1.15] text-navy">
          Notes on building <em className="italic text-accent">software that works.</em>
        </h1>
        <p className="mt-3.5 text-[16.5px] text-gray">
          Thoughts on shipping software, working with agencies, and building for small businesses and founders.
        </p>
      </div>

      {posts.length ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="group overflow-hidden rounded-card border border-line bg-white transition hover:-translate-y-1 hover:shadow-[0_20px_40px_-18px_rgba(20,43,79,0.22)]">
              {post.cover_image_url ? (
                <Image
                  src={post.cover_image_url}
                  alt=""
                  width={1200}
                  height={675}
                  sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  className="aspect-video w-full object-cover"
                />
              ) : (
                <div className="relative flex aspect-video items-center justify-center overflow-hidden bg-gradient-to-br from-pale to-sky">
                  <DotBlob size={180} className="left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-30" />
                  <span className="relative z-10 font-serif text-2xl text-navy">Meridian Notes</span>
                </div>
              )}
              <div className="p-5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">Meridian Notes</p>
                <h2 className="mt-2 font-serif text-2xl leading-tight text-navy">{post.title}</h2>
                {post.excerpt ? <p className="mt-3 text-[13.5px] leading-6 text-gray">{post.excerpt}</p> : null}
                {formatDate(post.published_at) ? <time dateTime={post.published_at ?? undefined} className="mt-4 block text-[11.5px] text-gray">{formatDate(post.published_at)}</time> : null}
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-2xl bg-pale py-20 text-center">
          <DotBlob size={220} className="left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-40" />
          <p className="relative z-10 text-[15px] font-medium text-gray">No posts published yet. Check back soon.</p>
        </div>
      )}
    </section>
  );
}
