export type LegalReviewState = "not_reviewed" | "business_detail_needed" | "ready_for_counsel";
export type LegalReviewItem = { id: string; area: "terms" | "privacy"; label: string };
export type LegalReviewDraft = Record<string, LegalReviewState>;

const states: LegalReviewState[] = ["not_reviewed", "business_detail_needed", "ready_for_counsel"];
const uuidLikeKey = /^[a-z][a-z0-9_]{1,63}$/;
const stateLabels: Record<LegalReviewState, string> = {
  not_reviewed: "Not reviewed",
  business_detail_needed: "Meridian details needed",
  ready_for_counsel: "Ready for qualified counsel",
};

export function legalReviewDraftMarkdown(items: LegalReviewItem[], draft: LegalReviewDraft, context?: { indemnificationDraft?: string; sourceLabel?: string }) {
  const sourceSection = context?.indemnificationDraft && context.sourceLabel ? [
    "## Supplied indemnification draft for counsel review",
    "",
    `Source: ${context.sourceLabel}`,
    "",
    ...context.indemnificationDraft.split("\n").map(line => `> ${line}`),
    "",
    "This is supplied template wording for review only; it is not approved or effective terms.",
    "",
  ] : [];
  return [
    "# Meridian Terms and Privacy counsel review checklist",
    "",
    "**Status: Internal preparation only.** This checklist is not legal advice, legal approval, publication, client consent or confirmation that any statement is accurate. Both source documents remain unapproved drafts.",
    "",
    ...sourceSection,
    ...items.flatMap(item => [
      `## ${item.area === "terms" ? "Terms" : "Privacy"}: ${item.label}`,
      "",
      `Preparation state: ${stateLabels[draft[item.id]]}`,
      "",
    ]),
  ].join("\n");
}

export function prepareLegalReview(input: { items: unknown; statesById: unknown }) {
  if (!Array.isArray(input.items) || input.items.length < 1 || input.items.length > 20 || !input.statesById || typeof input.statesById !== "object" || Array.isArray(input.statesById)) return { ok: false as const, error: "The legal review checklist is unavailable." };
  if (input.items.some(item => !item || typeof item !== "object" || Array.isArray(item) || !["terms", "privacy"].includes(String((item as Record<string, unknown>).area)) || typeof (item as Record<string, unknown>).label !== "string" || !(item as Record<string, unknown>).label || ((item as Record<string, unknown>).label as string).length > 500)) return { ok: false as const, error: "The legal review checklist could not be verified." };
  const ids = input.items.map(item => item && typeof item === "object" && !Array.isArray(item) ? (item as Record<string, unknown>).id : null);
  if (ids.some(id => typeof id !== "string" || !uuidLikeKey.test(id)) || new Set(ids).size !== ids.length) return { ok: false as const, error: "The legal review checklist could not be verified." };
  const source = input.statesById as Record<string, unknown>;
  if (Object.keys(source).length !== ids.length || ids.some(id => !states.includes(source[id as string] as LegalReviewState))) return { ok: false as const, error: "Choose a review-preparation state for every checklist item." };
  const draft = Object.fromEntries(ids.map(id => [id, source[id as string]])) as LegalReviewDraft;
  return { ok: true as const, draft };
}
