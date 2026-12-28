import { cache } from "react";
import { getPortalAccess, getClientOrganizationIds } from "@/lib/portal-access";
import { portalOwnerFilter, portalOwnsRecord } from "@/lib/portal-workspace-policy";
import { clientMeeting, clientMinutes, clientReferral, meetingScopeFilter, paymentReference, paymentReturnRecord, projectPreview } from "@/lib/portal-overview-policy";
import { loadClientInvoice } from "@/lib/client-invoice-data";

const projectScope = cache(async () => {
  const access = await getPortalAccess(); if (!access.allowed || !access.user) throw new Error("Account unavailable");
  const organizations = await getClientOrganizationIds(access.user.id); if (organizations.length > 100) throw new Error("Scope too large");
  return { access, scope: { userId: access.user.id, organizations } };
});
export async function loadClientProjectPreviews(page = 1, size: 6 | 25 = 25) {
  try {
    const { access, scope } = await projectScope();
    const result = await access.supabase.from("projects").select("id,client_id,organization_id,title,service_type,status,client_facing_status,client_status_message,created_at").or(portalOwnerFilter(scope, "client_id")).order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * size, (page - 1) * size + size);
    if (result.error || result.data?.some(record => !portalOwnsRecord(record, scope, "client_id"))) throw new Error("Projects unavailable");
    const rows = (result.data ?? []).map(projectPreview);
    return { ok: true as const, rows: rows.slice(0, size), hasMore: rows.length > size };
  } catch { return { ok: false as const, status: 503 }; }
}
export async function loadUnreadNotificationCount() {
  const access = await getPortalAccess(); if (!access.allowed || !access.user) return null;
  try {
    const result = await access.supabase.from("notifications").select("id", { count: "exact", head: true }).eq("recipient_id", access.user.id).is("read_at", null).is("dismissed_at", null);
    return !result.error && Number.isSafeInteger(result.count) && result.count! >= 0 ? result.count : null;
  } catch { return null; }
}
export async function loadPaymentReturn(reference: string) {
  const access = await getPortalAccess(); if (!access.allowed || !access.user) return { ok: false as const, status: 401 };
  if (!paymentReference(reference)) return { ok: false as const, status: 400 };
  try {
    const result = await access.supabase.from("payments").select("id,client_id,invoice_id,provider_reference").eq("client_id", access.user.id).eq("provider_reference", reference).maybeSingle();
    if (result.error) throw new Error("Return lookup unavailable");
    if (!result.data) return { ok: false as const, status: 404 };
    const record = paymentReturnRecord(result.data, access.user.id, reference);
    const invoice = await loadClientInvoice(record.invoiceId);
    if (!invoice.ok) throw new Error("Invoice context unavailable");
    const payment = invoice.data.payments.find(payment => payment.id === record.id);
    if (!payment) throw new Error("Payment context unavailable");
    return { ok: true as const, status: payment.status, invoiceId: record.invoiceId };
  } catch { return { ok: false as const, status: 503 }; }
}
export async function loadClientReferrals(page = 1, id?: string) {
  const access = await getPortalAccess(); if (!access.allowed || !access.user) return { ok: false as const, status: 401 };
  try {
    let query = access.supabase.from("referral_commissions").select("id,referrer_id,status,created_at,paid_at").eq("referrer_id", access.user.id).order("created_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 25, (page - 1) * 25 + 25);
    if (id) query = query.eq("id", id);
    const result = await query; if (result.error || (id && (result.data?.length ?? 0) > 1)) throw new Error("Referrals unavailable");
    const rows = (result.data ?? []).map(value => { const record = clientReferral(value, access.user!.id); if (id && record.id !== id) throw new Error("Unexpected referral"); return record; });
    if (id && !rows.length) return { ok: false as const, status: 404 };
    return { ok: true as const, rows: rows.slice(0, 25), hasMore: rows.length > 25 };
  } catch { return { ok: false as const, status: 503 }; }
}
export const loadClientMeetings = cache(async (page = 1, id?: string) => {
  try {
    const { access, scope } = await projectScope();
    const projects = await access.supabase.from("projects").select("id,client_id,organization_id").or(portalOwnerFilter(scope, "client_id")).order("id").limit(101);
    if (projects.error || (projects.data?.length ?? 0) > 100 || projects.data?.some(record => !portalOwnsRecord(record, scope, "client_id"))) throw new Error("Project scope unavailable");
    const meetingScope = { ...scope, projects: (projects.data ?? []).map(project => project.id) };
    let query = access.supabase.from("project_meetings").select("id,client_id,organization_id,project_id,title,status,starts_at,ends_at,timezone,meeting_url,agenda,client_notes").or(meetingScopeFilter(meetingScope)).order("starts_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * 25, (page - 1) * 25 + 25);
    if (id) query = query.eq("id", id);
    const result = await query; if (result.error || (id && (result.data?.length ?? 0) > 1)) throw new Error("Meetings unavailable");
    const rows = (result.data ?? []).map(value => { const record = clientMeeting(value, meetingScope); if (id && record.id !== id) throw new Error("Unexpected meeting"); return record; });
    if (id && !rows.length) return { ok: false as const, status: 404 };
    return { ok: true as const, rows: rows.slice(0, 25), hasMore: rows.length > 25 };
  } catch { return { ok: false as const, status: 503 }; }
});
export async function loadClientMeetingMinutes(id: string) {
  // Recheck the parent when called independently; meeting IDs never grant access.
  const meeting = await loadClientMeetings(1, id); if (!meeting.ok) return { ok: false as const };
  try {
    const access = await getPortalAccess();
    const result = await access.supabase.from("meeting_minutes").select("id,meeting_id,summary,decisions,action_items,next_steps,client_visible,status").eq("meeting_id", id).eq("client_visible", true).in("status", ["approved", "published"]).order("published_at", { ascending: false, nullsFirst: false }).order("id", { ascending: false }).limit(1);
    if (result.error || (result.data?.length ?? 0) > 1) throw new Error("Minutes unavailable");
    return { ok: true as const, minutes: result.data?.length ? clientMinutes(result.data[0], id) : null };
  } catch { return { ok: false as const }; }
}
