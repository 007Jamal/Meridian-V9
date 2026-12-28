export const transitionMap: Record<string, Record<string, string[]>> = {
  proposals: { draft: ["internal_review", "withdrawn"], internal_review: ["issued", "draft", "withdrawn"], issued: ["accepted", "changes_requested", "declined", "expired", "withdrawn"], changes_requested: ["resubmitted", "withdrawn"], resubmitted: ["issued", "changes_requested", "withdrawn"], accepted: [], declined: [], expired: [], withdrawn: [] },
  agreements: { draft: ["internal_review", "issued", "superseded"], internal_review: ["issued", "draft", "superseded"], issued: ["questions", "accepted", "declined", "expired", "superseded"], questions: ["revision", "accepted", "declined"], revision: ["internal_review", "issued", "superseded"], accepted: ["superseded"], declined: [], expired: [], superseded: [] },
  projects: { inquiry: ["draft", "proposal_sent", "review", "cancelled"], draft: ["planning", "cancelled"], planning: ["in_progress", "on_hold", "cancelled"], in_progress: ["awaiting_client", "on_hold", "ready_for_client_review", "changes_requested", "cancelled"], awaiting_client: ["in_progress", "on_hold", "cancelled"], on_hold: ["planning", "in_progress", "cancelled"], ready_for_client_review: ["changes_requested", "on_hold"], changes_requested: ["in_progress", "ready_for_client_review", "on_hold"], proposal_sent: ["review", "draft", "cancelled"], review: ["planning", "in_progress", "cancelled"], launched: ["on_hold"], completed: [], cancelled: [] },
  change_requests: { submitted: ["under_review", "withdrawn"], under_review: ["needs_information", "approved", "declined", "withdrawn"], needs_information: ["under_review", "withdrawn"], approved: ["implemented"], declined: [], withdrawn: [], implemented: [] },
  support_cases: { open: ["waiting_for_client", "in_progress", "escalated", "resolved", "closed"], waiting_for_client: ["in_progress", "open", "escalated", "resolved", "closed"], in_progress: ["waiting_for_client", "escalated", "resolved", "closed"], escalated: ["in_progress", "resolved", "closed"], resolved: ["open", "closed"], closed: [] },
  client_activation_records: { pending: ["approved", "rejected"], approved: ["revoked"], rejected: ["pending"], revoked: [] },
  invoices: { draft: ["pending_approval", "cancelled"], pending_approval: ["approved", "cancelled"], approved: ["issued", "cancelled"], issued: ["partially_paid", "paid", "overdue", "void", "disputed"], partially_paid: ["paid", "overdue", "disputed", "void"], overdue: ["partially_paid", "paid", "disputed", "void"], disputed: ["issued", "partially_paid", "paid", "void"], paid: ["void"], pending: ["issued", "cancelled"] },
  expenses: { pending: ["approved", "rejected", "cancelled"], approved: ["paid", "reimbursed", "cancelled"], paid: ["reimbursed"], reimbursed: [], rejected: [], cancelled: [] },
  financial_adjustments: { pending_approval: ["approved", "rejected", "cancelled"], approved: ["applied", "cancelled"], applied: [], rejected: [], cancelled: [] },
  refunds: { pending_approval: ["approved", "rejected"], approved: ["processing", "rejected"], processing: ["completed", "failed"], failed: ["processing"], completed: [], rejected: [] },
  leave_records: { pending: ["approved", "rejected", "cancelled"], approved: ["cancelled"], rejected: [], cancelled: [] },
};

type RecordRule = { initial: string; stateColumn: string; actorColumn?: string; fields: readonly string[] };
export const recordRules: Record<string, RecordRule> = {
  inquiries: { initial: "new", stateColumn: "status", fields: ["name","email","business_name","service_interest","budget_range","timeline","message","referral_source","company_size","preferred_contact_method","project_urgency","tech_stack","organization_id","client_facing_message","internal_explanation","reason_code","next_action"] },
  proposals: { initial: "draft", stateColumn: "status", actorColumn: "created_by", fields: ["proposal_number","title","summary","scope","deliverables","exclusions","currency","total_amount","validity_days","expires_at","client_id","organization_id","inquiry_id","project_id"] },
  agreements: { initial: "draft", stateColumn: "status", actorColumn: "created_by", fields: ["agreement_number","title","version_label","client_id","organization_id","project_id","proposal_id","document_file_id"] },
  projects: { initial: "draft", stateColumn: "status", fields: ["client_id","organization_id","title","service_id","service_type","total_fee","primary_pm_id","backup_pm_id","lead_id","client_facing_status","client_status_message","internal_status_explanation","status_reason_code","next_action","brand_colors","brand_fonts","brand_voice_notes","existing_site_url","inspiration_links","needs_brand_creation","social_links","style_preferences"] },
  change_requests: { initial: "submitted", stateColumn: "status", actorColumn: "requested_by", fields: ["project_id","title","description","reason","scope_impact","cost_impact","timeline_impact_days","internal_notes","client_facing_message"] },
  client_activation_records: { initial: "pending", stateColumn: "activation_status", fields: ["profile_id","organization_id","project_id","proposal_id","agreement_id","reason"] },
  support_cases: { initial: "open", stateColumn: "status", actorColumn: "created_by", fields: ["client_id","organization_id","project_id","conversation_id","title","description","internal_notes","client_facing_message","priority"] },
  invoices: { initial: "draft", stateColumn: "status", fields: ["invoice_number","client_id","client_organization_id","project_id","description","notes","amount","subtotal","discount_amount","tax_amount","total_amount","currency","due_date","payment_mode","billing_name","billing_email","billing_address"] },
  expenses: { initial: "pending", stateColumn: "status", actorColumn: "submitted_by", fields: ["category","description","amount","currency","incurred_at","department_id","project_id","document_id"] },
  financial_adjustments: { initial: "pending_approval", stateColumn: "status", actorColumn: "requested_by", fields: ["adjustment_type","amount","currency","invoice_id","project_id","reason"] },
  refunds: { initial: "pending_approval", stateColumn: "status", actorColumn: "requested_by", fields: ["amount","currency","payment_id","reason"] },
  leave_records: { initial: "pending", stateColumn: "status", fields: ["profile_id","leave_type","start_date","end_date","reason"] },
};

const immutableFields = new Set(["id","created_at","updated_at","created_by","requested_by","submitted_by","reviewed_by","reviewed_at","approved_by","approved_at","accepted_by","accepted_at","declined_at","issued_at","paid_at","voided_at","resolved_by","resolved_at","deposit_paid","__proto__","constructor","prototype"]);
const ownershipFields = new Set(["client_id","organization_id","client_organization_id","profile_id","project_id","inquiry_id","proposal_id","agreement_id","payment_id","invoice_id","proposal_number","agreement_number","invoice_number"]);

export class WorkflowInputError extends Error {}

function objectInput(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new WorkflowInputError("An object payload is required.");
  return input as Record<string, unknown>;
}

export function getRecordRule(table: string) {
  return Object.hasOwn(recordRules, table) ? recordRules[table] : undefined;
}

const editableStates: Record<string, readonly string[]> = {
  proposals: ["draft", "internal_review", "changes_requested", "resubmitted"],
  agreements: ["draft", "internal_review", "revision"],
  invoices: ["draft"],
};

export function getEditStateFilter(table: string) {
  const rule = getRecordRule(table);
  return rule && Object.hasOwn(editableStates, table) ? { column: rule.stateColumn, states: editableStates[table], mustBeUnissued: true } : null;
}

// Business state and actor evidence cannot be set through generic editing APIs.
export function prepareRecordWrite(table: string, input: unknown, mode: "create" | "update", actorId: string) {
  const source = objectInput(input);
  const rule = getRecordRule(table);
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(source)) {
    if (immutableFields.has(key)) throw new WorkflowInputError("System-managed fields cannot be written.");
    if (rule && (key === "status" || key === rule.stateColumn)) {
      if (mode !== "create" || value !== rule.initial) throw new WorkflowInputError("Use the workflow action to change state.");
      continue;
    }
    if (rule && !rule.fields.includes(key)) throw new WorkflowInputError("Unsupported business field.");
    if (rule && mode === "update" && ownershipFields.has(key)) throw new WorkflowInputError("Ownership and official document numbers cannot be changed through this editor.");
    result[key] = value;
  }
  if (rule && mode === "create") {
    result[rule.stateColumn] = rule.initial;
    if (rule.actorColumn) result[rule.actorColumn] = actorId;
  }
  return result;
}

export function parseRecordWrite(table: string, input: unknown, mode: "create" | "update", actorId: string) {
  try {
    return { ok: true as const, payload: prepareRecordWrite(table, input, mode, actorId) };
  } catch (error) {
    if (error instanceof WorkflowInputError) return { ok: false as const, error: error.message };
    throw error;
  }
}

const transitionFields: Record<string, readonly string[]> = {
  inquiries: ["client_facing_message","internal_explanation","reason_code","next_action"],
  proposals: [],
  agreements: [],
  projects: ["client_facing_status","client_status_message","internal_status_explanation","status_reason_code","next_action"],
  change_requests: ["client_facing_message","internal_notes","scope_impact","cost_impact","timeline_impact_days","reason"],
  client_activation_records: ["reason"],
  support_cases: ["client_facing_message","internal_notes","priority"],
  invoices: ["notes"],
  expenses: [],
  financial_adjustments: ["reason"],
  refunds: ["reason"],
  leave_records: ["reason"],
};

export function prepareTransition(table: string, current: string, next: string, fields: unknown, actorId: string, timestamp: string) {
  const rule = getRecordRule(table);
  if (!rule || !Object.hasOwn(transitionMap, table)) throw new WorkflowInputError("This workflow requires a dedicated lifecycle action.");
  if (table === "projects" && next === "completed") throw new WorkflowInputError("Project completion requires a dedicated action with recorded client review.");
  if (!Object.hasOwn(transitionMap[table], current) || !transitionMap[table][current].includes(next)) throw new WorkflowInputError("Invalid workflow transition.");
  if (table === "invoices" && ["issued", "partially_paid", "paid"].includes(next)) throw new WorkflowInputError("Use the invoice issuing or verified payment operation.");
  if (table === "refunds" && next === "completed") throw new WorkflowInputError("Refund completion requires verified payment-provider processing.");
  if (["proposals", "agreements"].includes(table) && ["accepted", "declined", "changes_requested", "questions"].includes(next)) throw new WorkflowInputError("Use the authorized client response action.");
  const source = objectInput(fields);
  for (const key of Object.keys(source)) if (!transitionFields[table]?.includes(key)) throw new WorkflowInputError("Unsupported transition field.");
  const payload: Record<string, unknown> = { ...source, [rule.stateColumn]: next };
  if (next === "approved") {
    if (["expenses","financial_adjustments","refunds","leave_records","client_activation_records","change_requests"].includes(table)) payload.approved_by = actorId;
    if (["expenses","financial_adjustments","refunds","client_activation_records","change_requests"].includes(table)) payload.approved_at = timestamp;
  }
  if (next === "issued" && ["proposals","agreements"].includes(table)) payload.issued_at = timestamp;
  if (table === "support_cases" && next === "resolved") { payload.resolved_by = actorId; payload.resolved_at = timestamp; }
  if (table === "support_cases" && current === "resolved" && next === "open") { payload.resolved_by = null; payload.resolved_at = null; }
  return payload;
}
