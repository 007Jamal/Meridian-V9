import { getClientOrganizationIds, getPortalAccess } from "@/lib/portal-access";
import { commercialOwnerFilter, commercialRpcError, parseCommercialReview, projectCommercialDocument, visibleCommercialStates, type CommercialKind, type CommercialReview } from "@/lib/client-commercial-policy";
import { jsonObject } from "@/lib/request-utils";

export const commercialTable = { proposal: "proposals", agreement: "agreements" } as const;
const columns = {
  proposal: "id,proposal_number,title,status,issued_at,updated_at,summary,scope,deliverables,exclusions,total_amount::text,currency,expires_at",
  agreement: "id,agreement_number,title,status,issued_at,updated_at,version_label,document_file_id",
} as const;
const listColumns = {
  proposal: "id,proposal_number,title,status,issued_at,updated_at,expires_at",
  agreement: "id,agreement_number,title,status,issued_at,updated_at,version_label",
} as const;

export async function getCommercialList(kind: CommercialKind, page = 1) {
  const access = await getPortalAccess();
  if (!access.allowed || !access.user) return { ok: false as const, error: "Sign in to view your documents." };
  try {
    const organizations = await getClientOrganizationIds(access.user.id);
    const offset = (Math.max(1, Math.trunc(page)) - 1) * 25;
    const { data, error } = await access.supabase.from(commercialTable[kind]).select(listColumns[kind])
      .or(commercialOwnerFilter(access.user.id, organizations)).not("issued_at", "is", null).in("status", [...visibleCommercialStates[kind]])
      .order("issued_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + 25);
    if (error) return { ok: false as const, error: "We couldn't load your documents. Please try again later." };
    const rows = (data ?? []).map(row => projectCommercialDocument(kind, jsonObject(row) ?? {}));
    return { ok: true as const, rows: rows.slice(0, 25), hasMore: rows.length > 25 };
  } catch {
    return { ok: false as const, error: "We couldn't verify document access. Please try again later." };
  }
}

export async function getCommercialReview(kind: CommercialKind, id: string) {
  const { supabase, user, allowed } = await getPortalAccess();
  if (!user) return { ok: false as const, status: 401, error: "Sign in to view this document." };
  if (!allowed) return { ok: false as const, status: 403, error: "Account access is unavailable." };
  const { data, error } = await supabase.rpc("meridian_client_commercial", { p_kind: kind, p_id: id });
  if (!error && data) {
    const review = parseCommercialReview(data);
    if (!review || review.document.id !== id || review.document.kind !== kind) return { ok: false as const, status: 503, error: "The document could not be verified. Please try again later." };
    return { ok: true as const, data: review };
  }
  const failure = commercialRpcError(error?.code);
  if (failure.status !== 503) return { ok: false as const, ...failure };
  // Keep existing issued documents readable while the additive RPC awaits review.
  // No direct table update fallback is permitted for responses.
  try {
    const organizations = await getClientOrganizationIds(user.id);
    const fallback = await supabase.from(commercialTable[kind]).select(columns[kind]).eq("id", id)
      .or(commercialOwnerFilter(user.id, organizations)).not("issued_at", "is", null).in("status", [...visibleCommercialStates[kind]]).maybeSingle();
    if (fallback.error) return { ok: false as const, status: 503, error: "We couldn't load this document. Please try again later." };
    const row = jsonObject(fallback.data);
    if (!row) return { ok: false as const, status: 404, error: "This document is unavailable." };
    return { ok: true as const, data: { document: projectCommercialDocument(kind, row), version: null, actions: [], responses: [], document_link: null, response_service_available: false } satisfies CommercialReview };
  } catch {
    return { ok: false as const, status: 503, error: "We couldn't verify document access. Please try again later." };
  }
}
