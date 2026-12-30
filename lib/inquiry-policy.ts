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

export function prepareInquiryReview(input: { clientMessage: string; internalExplanation: string; reasonCode: string; nextAction: string }) {
  const clientMessage = input.clientMessage.trim();
  const internalExplanation = input.internalExplanation.trim();
  const reasonCode = input.reasonCode.trim();
  const nextAction = input.nextAction.trim();
  if (clientMessage.length > 2000) return { ok: false as const, error: "Use at most 2,000 characters for the client update." };
  if (internalExplanation.length > 4000) return { ok: false as const, error: "Use at most 4,000 characters for the internal explanation." };
  if (reasonCode.length > 120) return { ok: false as const, error: "Use at most 120 characters for the reason." };
  if (nextAction.length < 5 || nextAction.length > 300) return { ok: false as const, error: "Enter a next action using 5–300 characters." };
  return { ok: true as const, draft: { clientMessage, internalExplanation, reasonCode, nextAction } };
}
