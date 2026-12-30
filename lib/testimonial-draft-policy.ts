export type TestimonialDraftInput = { attribution: string; relationship: string; quote: string };
export type TestimonialDraft = { attribution: string; relationship: string; quote: string; consent: "unverified" };

function containsContactDetail(value: string) {
  return /\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b/i.test(value) || /(?:\+?\d[\d\s().-]{7,}\d)/.test(value);
}

export function prepareTestimonialDraft(input: TestimonialDraftInput): { ok: true; draft: TestimonialDraft } | { ok: false; error: string } {
  const attribution = input.attribution.trim();
  const relationship = input.relationship.trim();
  const quote = input.quote.trim();
  if (attribution.length > 100) return { ok: false, error: "Use at most 100 characters for public attribution." };
  if (relationship.length < 2 || relationship.length > 100) return { ok: false, error: "Use 2–100 characters for the service or relationship context." };
  if (quote.length < 30 || quote.length > 1200) return { ok: false, error: "Use 30–1,200 characters for the testimonial text." };
  if (containsContactDetail(attribution) || containsContactDetail(relationship) || containsContactDetail(quote)) return { ok: false, error: "Remove email addresses or phone numbers before continuing." };
  return { ok: true, draft: { attribution, relationship, quote, consent: "unverified" } };
}
