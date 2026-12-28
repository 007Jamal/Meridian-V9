export type BlogDraftInput = { title: string; slug: string; excerpt: string; content: string };
export type BlogDraft = { title: string; slug: string; excerpt: string; content: string; canonicalPath: string };

export function prepareBlogDraft(input: BlogDraftInput): { ok: true; draft: BlogDraft } | { ok: false; error: string } {
  const title = input.title.trim();
  const slug = input.slug.trim().toLowerCase();
  const excerpt = input.excerpt.trim();
  const content = input.content.trim();
  if (title.length < 12 || title.length > 120) return { ok: false, error: "Use 12–120 characters for the article title." };
  if (slug.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: "Use a lowercase URL slug with words separated by single hyphens." };
  if (excerpt.length < 40 || excerpt.length > 320) return { ok: false, error: "Use 40–320 characters for the excerpt and search description." };
  if (content.length < 100 || content.length > 20000) return { ok: false, error: "Use 100–20,000 characters for the article body." };
  return { ok: true, draft: { title, slug, excerpt, content, canonicalPath: `/blog/${slug}` } };
}
