export type PortfolioDraftInput = {
  title: string; slug: string; summary: string; description: string; projectType: "concept" | "client_work";
  clientName: string; industry: string; seoTitle: string; seoDescription: string;
};
export type PortfolioDraft = Omit<PortfolioDraftInput, "projectType"> & { projectType: "concept" | "client_work"; canonicalPath: string; consent: "unverified" };

export function preparePortfolioDraft(input: PortfolioDraftInput): { ok: true; draft: PortfolioDraft } | { ok: false; error: string } {
  const title = input.title.trim();
  const slug = input.slug.trim().toLowerCase();
  const summary = input.summary.trim();
  const description = input.description.trim();
  const clientName = input.clientName.trim();
  const industry = input.industry.trim();
  const seoTitle = input.seoTitle.trim();
  const seoDescription = input.seoDescription.trim();
  if (title.length < 8 || title.length > 140) return { ok: false, error: "Use 8–140 characters for the project title." };
  if (slug.length > 120 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: "Use a lowercase URL slug with words separated by single hyphens." };
  if (summary.length < 30 || summary.length > 300) return { ok: false, error: "Use 30–300 characters for the portfolio summary." };
  if (description.length < 60 || description.length > 4000) return { ok: false, error: "Use 60–4,000 characters for the case study description." };
  if (clientName.length > 120 || industry.length > 100) return { ok: false, error: "Keep client name and industry within their character limits." };
  if (seoTitle.length > 140 || seoDescription.length > 320) return { ok: false, error: "SEO title or description exceeds its character limit." };
  if (input.projectType === "concept" && clientName) return { ok: false, error: "A concept project cannot identify a client." };
  return { ok: true, draft: { title, slug, summary, description, projectType: input.projectType, clientName, industry, seoTitle, seoDescription, canonicalPath: `/portfolio/${slug}`, consent: "unverified" } };
}
