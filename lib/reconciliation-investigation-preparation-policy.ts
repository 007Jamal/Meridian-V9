export type InvestigationCategory = "provider_event" | "amount_currency" | "duplicate_delivery" | "invoice_balance" | "refund_adjustment";
export type ReconciliationInvestigationDraft = { recordId: string; category: InvestigationCategory; rationale: string; nextAction: string };

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const categories: InvestigationCategory[] = ["provider_event", "amount_currency", "duplicate_delivery", "invoice_balance", "refund_adjustment"];

export function prepareReconciliationInvestigation(input: { recordIds: unknown; recordId: unknown; category: unknown; rationale: unknown; nextAction: unknown }) {
  if (!Array.isArray(input.recordIds) || input.recordIds.length < 1 || input.recordIds.length > 25 || input.recordIds.some(id => typeof id !== "string" || !uuid.test(id)) || new Set(input.recordIds).size !== input.recordIds.length) return { ok: false as const, error: "Choose from the current verified reconciliation records." };
  if (typeof input.recordId !== "string" || !uuid.test(input.recordId) || !input.recordIds.includes(input.recordId)) return { ok: false as const, error: "Choose a reconciliation record from this page." };
  if (!categories.includes(input.category as InvestigationCategory)) return { ok: false as const, error: "Choose an investigation area." };
  if (typeof input.rationale !== "string" || input.rationale.trim().length < 20 || input.rationale.length > 1000) return { ok: false as const, error: "Enter an internal rationale of 20–1,000 characters." };
  if (typeof input.nextAction !== "string" || input.nextAction.trim().length < 5 || input.nextAction.length > 500) return { ok: false as const, error: "Enter a next action of 5–500 characters." };
  return { ok: true as const, draft: { recordId: input.recordId, category: input.category as InvestigationCategory, rationale: input.rationale.trim(), nextAction: input.nextAction.trim() } satisfies ReconciliationInvestigationDraft };
}
