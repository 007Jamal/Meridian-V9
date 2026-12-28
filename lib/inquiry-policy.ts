type QueryValue = string | string[] | undefined;
const searchFields = ["name", "email", "business_name", "service_interest"] as const;
export type InquirySearchField = (typeof searchFields)[number];

export function inquiryListQuery(params: { page?: QueryValue; q?: QueryValue; field?: QueryValue }) {
  const rawPage = typeof params.page === "string" ? Number(params.page) : 1;
  const page = Number.isSafeInteger(rawPage) && rawPage > 0 ? Math.min(rawPage, 10000) : 1;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const field = searchFields.includes(params.field as InquirySearchField) ? params.field as InquirySearchField : "name";
  return { page, q: q.slice(0, 100), field, error: q.length > 100 ? "Use at most 100 characters to search." : null };
}

export type InquiryProposalSource = {
  id: string; name: string; business_name: string | null;
  service_interest: string | null; message: string | null;
};

export function inquiryProposalSeed(source: InquiryProposalSource) {
  const service = source.service_interest?.trim() || "Project";
  const customer = source.business_name?.trim() || source.name.trim();
  return { title: `${service} proposal`.slice(0, 180), summary: `Prepared for ${customer}.`.slice(0, 4000), scope: (source.message?.trim() || "").slice(0, 30000) };
}
