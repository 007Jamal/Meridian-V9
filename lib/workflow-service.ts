import { createClient } from "@/lib/supabase/server";

const allowed = new Set(["inquiries", "proposals", "agreements", "projects", "change_requests", "support_cases", "client_activation_records", "permission_requests", "invoices", "expenses", "financial_adjustments", "refunds", "leave_records"]);

const transitionMap: Record<string, Record<string, string[]>> = {
  proposals: { draft: ["internal_review", "withdrawn"], internal_review: ["issued", "draft", "withdrawn"], issued: ["accepted", "changes_requested", "declined", "expired", "withdrawn"], changes_requested: ["resubmitted", "withdrawn"], resubmitted: ["issued", "changes_requested", "withdrawn"], accepted: [], declined: [], expired: [], withdrawn: [] },
  agreements: { draft: ["internal_review", "issued", "superseded"], internal_review: ["issued", "draft", "superseded"], issued: ["questions", "accepted", "declined", "expired", "superseded"], questions: ["revision", "accepted", "declined"], revision: ["internal_review", "issued", "superseded"], accepted: ["superseded"], declined: [], expired: [], superseded: [] },
  projects: { inquiry: ["draft", "proposal_sent", "review", "cancelled"], draft: ["planning", "cancelled"], planning: ["in_progress", "on_hold", "cancelled"], in_progress: ["awaiting_client", "on_hold", "ready_for_client_review", "changes_requested", "completed", "cancelled"], awaiting_client: ["in_progress", "on_hold", "cancelled"], on_hold: ["planning", "in_progress", "cancelled"], ready_for_client_review: ["changes_requested", "completed", "on_hold"], changes_requested: ["in_progress", "ready_for_client_review", "on_hold"], proposal_sent: ["review", "draft", "cancelled"], review: ["planning", "in_progress", "cancelled"], launched: ["completed", "on_hold"], completed: [], cancelled: [] },
  change_requests: { submitted: ["under_review", "withdrawn"], under_review: ["needs_information", "approved", "declined", "withdrawn"], needs_information: ["under_review", "withdrawn"], approved: ["implemented"], declined: [], withdrawn: [], implemented: [] },
  support_cases: { open: ["waiting_for_client", "in_progress", "escalated", "resolved", "closed"], waiting_for_client: ["in_progress", "open", "escalated", "resolved", "closed"], in_progress: ["waiting_for_client", "escalated", "resolved", "closed"], escalated: ["in_progress", "resolved", "closed"], resolved: ["open", "closed"], closed: [] },
  client_activation_records: { pending: ["approved", "rejected"], approved: ["revoked"], rejected: ["pending"], revoked: [] },
  invoices: { draft: ["pending_approval", "cancelled"], pending_approval: ["approved", "cancelled"], approved: ["issued", "cancelled"], issued: ["partially_paid", "paid", "overdue", "void", "disputed"], partially_paid: ["paid", "overdue", "disputed", "void"], overdue: ["partially_paid", "paid", "disputed", "void"], disputed: ["issued", "partially_paid", "paid", "void"], paid: ["void"], pending: ["issued", "cancelled"] },
  expenses: { pending: ["approved", "rejected", "cancelled"], approved: ["paid", "reimbursed", "cancelled"], paid: ["reimbursed"], reimbursed: [], rejected: [], cancelled: [] },
  financial_adjustments: { pending_approval: ["approved", "rejected", "cancelled"], approved: ["applied", "cancelled"], applied: [], rejected: [], cancelled: [] },
  refunds: { pending_approval: ["approved", "rejected"], approved: ["processing", "rejected"], processing: ["completed", "failed"], failed: ["processing"], completed: [], rejected: [] },
  leave_records: { pending: ["approved", "rejected", "cancelled"], approved: ["cancelled"], rejected: [], cancelled: [] },
};

const permissionByTable: Record<string, string> = {
  inquiries: "crm.manage", proposals: "crm.manage", agreements: "crm.manage", projects: "projects.edit", change_requests: "projects.manage", support_cases: "clients.manage", client_activation_records: "clients.manage", permission_requests: "permissions.approve",
  invoices: "finance.manage", expenses: "finance.manage", financial_adjustments: "finance.manage", refunds: "finance.manage", leave_records: "hr.manage",
};

export async function transitionWorkflow(table: string, id: string, status: string, extra: Record<string, unknown> = {}) {
  if (!allowed.has(table)) return { status: 400, body: { error: "Unsupported workflow." } };
  if (!id || !status) return { status: 400, body: { error: "Missing workflow id or status." } };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { status: 401, body: { error: "Authentication required." } };

  const { data: profile } = await supabase.from("profiles").select("role,employment_status").eq("id", user.id).maybeSingle();
  if (!profile || profile.employment_status && profile.employment_status !== "active") return { status: 403, body: { error: "Account is not authorized." } };

  const permission = permissionByTable[table];
  const elevated = ["founder", "ceo"].includes(profile.role ?? "");
  if (!elevated) {
    const { data: rolePermission } = await supabase.from("role_permissions").select("permission_key").eq("role_key", profile.role ?? "").eq("permission_key", permission).maybeSingle();
    const { data: grant } = await supabase.from("permission_grants").select("id").eq("user_id", user.id).eq("permission_key", permission).eq("scope_type", "global").is("revoked_at", null).or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`).maybeSingle();
    if (!rolePermission && !grant) return { status: 403, body: { error: "Insufficient permission." } };
  }

  if (transitionMap[table]) {
    const { data: current, error: currentError } = await supabase.from(table).select("status").eq("id", id).maybeSingle();
    if (currentError || !current) return { status: 404, body: { error: "Workflow record not found." } };
    const next = transitionMap[table][String(current.status)] ?? [];
    if (!next.includes(status)) return { status: 409, body: { error: `Invalid ${table} transition from ${current.status} to ${status}.` } };
  }

  const payload: Record<string, unknown> = { status, ...extra };
  if (table === "expenses" && status === "approved") { payload.approved_by = user.id; payload.approved_at = new Date().toISOString(); }
  if (table === "refunds" && status === "approved") payload.approved_by = user.id;
  if (table === "financial_adjustments" && status === "approved") { payload.approved_by = user.id; payload.approved_at = new Date().toISOString(); }
  if (table === "leave_records" && status === "approved") payload.approved_by = user.id;
  const { data, error } = await supabase.from(table).update(payload).eq("id", id).select("*").single();
  if (error) return { status: 400, body: { error: error.message } };
  return { status: 200, body: { data } };
}
