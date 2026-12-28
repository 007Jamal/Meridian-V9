export type CommercialKind = "proposal" | "agreement";
export const commercialActions = {
  accept_proposal: { kind: "proposal", status: "accepted", label: "Accept proposal" },
  decline_proposal: { kind: "proposal", status: "declined", label: "Decline proposal" },
  request_proposal_changes: { kind: "proposal", status: "changes_requested", label: "Request changes" },
  accept_agreement: { kind: "agreement", status: "accepted", label: "Accept agreement" },
  decline_agreement: { kind: "agreement", status: "declined", label: "Decline agreement" },
  request_agreement_revision: { kind: "agreement", status: "questions", label: "Ask a question or request changes" },
} as const;
export type CommercialAction = keyof typeof commercialActions;
export const visibleCommercialStates = {
  proposal: ["issued", "accepted", "changes_requested", "declined", "expired", "withdrawn"],
  agreement: ["issued", "questions", "accepted", "declined", "expired", "superseded"],
} as const;
export const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
export const isCommercialKind = (value: unknown): value is CommercialKind => value === "proposal" || value === "agreement";
export const isCommercialAction = (value: unknown): value is CommercialAction => typeof value === "string" && Object.hasOwn(commercialActions, value);

export function commercialOwnerFilter(userId: string, organizations: string[]) {
  if (!isUuid(userId) || organizations.some(id => !isUuid(id))) throw new Error("Invalid ownership scope.");
  const own = `and(organization_id.is.null,client_id.eq.${userId})`;
  const ids = [...new Set(organizations)];
  return ids.length ? `${own},organization_id.in.(${ids.join(",")})` : own;
}

export type CommercialDocument = {
  id: string; kind: CommercialKind; number: string; title: string; status: string;
  issued_at: string | null; updated_at: string | null;
  summary?: string | null; scope?: string | null; deliverables?: unknown; exclusions?: unknown;
  amount?: string | null; currency?: string | null; expires_at?: string | null;
  version_label?: string | null; document_reference?: string | null;
};
export type CommercialReview = {
  document: CommercialDocument;
  version: string | null;
  actions: CommercialAction[];
  responses: { id: string; action: CommercialAction; status: string; note: string | null; created_at: string; version_token: string }[];
  document_link: { document_id?: string; media_file_id?: string } | null;
  response_service_available: boolean;
};

export function parseCommercialResponse(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false as const, error: "An object request is required." };
  const value = input as Record<string, unknown>;
  if (!isCommercialAction(value.action) || !isUuid(value.id)) return { ok: false as const, error: "A valid response and record are required." };
  if (typeof value.version !== "string" || !/^[0-9a-f]{64}$/.test(value.version)) return { ok: false as const, error: "Reload and review the current document before responding." };
  const action = commercialActions[value.action];
  if (value.status !== undefined && value.status !== action.status) return { ok: false as const, error: "The response does not match its action." };
  if (value.note !== undefined && value.note !== null && typeof value.note !== "string") return { ok: false as const, error: "The response note must be text." };
  const note = typeof value.note === "string" ? value.note.trim() : "";
  if (note.length > 4000) return { ok: false as const, error: "Keep your response within 4,000 characters." };
  if (action.status === "accepted" && value.accept !== true) return { ok: false as const, error: "Confirm that you reviewed this version." };
  if (["questions", "changes_requested"].includes(action.status) && !note) return { ok: false as const, error: "Describe your question or requested changes." };
  return { ok: true as const, data: { id: value.id, kind: action.kind, action: value.action, version: value.version, note: note || null, accept: value.accept === true } };
}

const nullableText = (value: unknown) => typeof value === "string" ? value : null;
// Read-only fallback when the transaction candidate has not been deployed.
// No version token is invented and no response action is enabled.
export function projectCommercialDocument(kind: CommercialKind, value: Record<string, unknown>): CommercialDocument {
  if (!isUuid(value.id) || typeof value.title !== "string" || typeof value.status !== "string") throw new Error("Invalid commercial record.");
  const common = { id: value.id, kind, title: value.title, status: value.status, issued_at: nullableText(value.issued_at), updated_at: nullableText(value.updated_at) };
  if (kind === "proposal") return { ...common, number: nullableText(value.proposal_number) ?? "Proposal", summary: nullableText(value.summary), scope: nullableText(value.scope), deliverables: value.deliverables ?? [], exclusions: value.exclusions ?? [], amount: nullableText(value.total_amount), currency: nullableText(value.currency), expires_at: nullableText(value.expires_at) };
  return { ...common, number: nullableText(value.agreement_number) ?? "Agreement", version_label: nullableText(value.version_label), document_reference: nullableText(value.document_file_id) };
}

export function commercialRpcError(code: string | undefined) {
  if (["PGRST202", "42883"].includes(code ?? "")) return { status: 503, error: "Review actions are temporarily unavailable. Please contact Meridian." };
  if (code === "42501") return { status: 404, error: "This document is unavailable." };
  if (["40001", "40P01"].includes(code ?? "")) return { status: 409, error: "The document changed or is no longer open for response. Reload it before trying again." };
  if (code === "22023") return { status: 400, error: "Review this version, confirm your choice and include any requested changes." };
  return { status: 500, error: "We couldn't record your response. Please try again later." };
}

export function parseCommercialReview(input: unknown): CommercialReview | null {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const value = input as Record<string, unknown>;
  if (!value.document || typeof value.document !== "object" || Array.isArray(value.document)) return null;
  const source = value.document as Record<string, unknown>;
  if (!isCommercialKind(source.kind) || typeof value.version !== "string" || !/^[0-9a-f]{64}$/.test(value.version)) return null;
  if (!Array.isArray(value.actions) || value.actions.some(action => !isCommercialAction(action) || commercialActions[action].kind !== source.kind)) return null;
  if (!Array.isArray(value.responses) || value.responses.length > 20) return null;
  const responses: CommercialReview["responses"] = [];
  for (const raw of value.responses) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
    const item = raw as Record<string, unknown>;
    if (!isUuid(item.id) || !isCommercialAction(item.action) || typeof item.status !== "string" || typeof item.created_at !== "string" || typeof item.version_token !== "string" || !/^[0-9a-f]{64}$/.test(item.version_token) || (item.note !== null && typeof item.note !== "string")) return null;
    if (commercialActions[item.action].kind !== source.kind) return null;
    responses.push({ id: item.id, action: item.action, status: item.status, note: item.note, created_at: item.created_at, version_token: item.version_token });
  }
  let link: CommercialReview["document_link"] = null;
  if (value.document_link && typeof value.document_link === "object") {
    const raw = value.document_link as Record<string, unknown>;
    if (isUuid(raw.document_id) && !raw.media_file_id) link = { document_id: raw.document_id };
    else if (isUuid(raw.media_file_id) && !raw.document_id) link = { media_file_id: raw.media_file_id };
    else return null;
  }
  if (value.actions.includes("accept_agreement") && !link) return null;
  try {
    const document = projectCommercialDocument(source.kind, { ...source, proposal_number: source.number, agreement_number: source.number, total_amount: source.amount, document_file_id: source.document_reference });
    return { document, version: value.version, actions: value.actions as CommercialAction[], responses, document_link: link, response_service_available: true };
  } catch { return null; }
}
