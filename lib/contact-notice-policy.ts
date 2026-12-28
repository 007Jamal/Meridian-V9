export function hasDraftNoticeAcknowledgement(value: unknown): boolean {
  return !!value && typeof value === "object" && !Array.isArray(value) && (value as Record<string, unknown>).draftNoticeAcknowledged === true;
}

export function contactInquiryInsert(input: { name: string; email: string; business: string; what: string; budget: string; timeline: string; more: string; hear: string }) {
  return {
    name: input.name,
    email: input.email,
    business_name: input.business || null,
    service_interest: input.what || null,
    budget_range: input.budget || null,
    timeline: input.timeline || null,
    message: input.more || null,
    referral_source: input.hear || null,
    status: "new",
    terms_accepted_at: null,
    privacy_accepted_at: null,
  };
}
