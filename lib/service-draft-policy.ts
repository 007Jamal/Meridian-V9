export type ServiceDraftInput = {
  name: string;
  slug: string;
  contactValue: string;
  summary: string;
  description: string;
  order: string;
  active: boolean;
  comingSoon: boolean;
};

export type ServiceDraft = Omit<ServiceDraftInput, "order"> & { order: number };

export function prepareServiceDraft(input: ServiceDraftInput): { ok: true; draft: ServiceDraft } | { ok: false; error: string } {
  const name = input.name.trim();
  const slug = input.slug.trim().toLowerCase();
  const contactValue = input.contactValue.trim();
  const summary = input.summary.trim();
  const description = input.description.trim();
  const orderText = input.order.trim();
  const order = Number(orderText);

  if (name.length < 3 || name.length > 100) return { ok: false, error: "Use 3–100 characters for the service name." };
  if (slug.length > 100 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return { ok: false, error: "Use a lowercase URL slug with words separated by single hyphens." };
  if (contactValue.length < 2 || contactValue.length > 80) return { ok: false, error: "Use 2–80 characters for the enquiry service label." };
  if (summary.length < 20 || summary.length > 300) return { ok: false, error: "Use 20–300 characters for the public summary." };
  if (description.length < 40 || description.length > 3000) return { ok: false, error: "Use 40–3,000 characters for the public description." };
  if (!/^(0|[1-9]\d{0,3})$/.test(orderText) || !Number.isInteger(order) || order > 9999) return { ok: false, error: "Display order must be a whole number from 0 to 9,999." };
  if (!input.active && !input.comingSoon) return { ok: false, error: "Keep the service active or mark it as coming soon." };

  return { ok: true, draft: { name, slug, contactValue, summary, description, order, active: input.active, comingSoon: input.comingSoon } };
}
