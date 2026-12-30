import { requireAdminAccess } from "@/lib/admin-core";
import { getRecordRule, prepareTransition, WorkflowInputError } from "@/lib/workflow-policy";
import { jsonObject } from "@/lib/request-utils";

const permissionByTable: Record<string, string> = {
  inquiries: "crm.manage", proposals: "crm.manage", agreements: "crm.manage", projects: "projects.edit", change_requests: "projects.manage", support_cases: "clients.manage", client_activation_records: "clients.manage", permission_requests: "permissions.approve",
  invoices: "finance.manage", expenses: "finance.manage", financial_adjustments: "finance.manage", refunds: "finance.manage", leave_records: "hr.manage",
};

export async function transitionWorkflow(table: string, id: string, status: string, extra: unknown = {}) {
  if (!Object.hasOwn(permissionByTable, table)) return { status: 400, body: { error: "Unsupported workflow." } };
  if (!id || !status) return { status: 400, body: { error: "Missing workflow id or status." } };
  const { supabase, user, allowed } = await requireAdminAccess(permissionByTable[table]);
  if (!user) return { status: 401, body: { error: "Authentication required." } };
  if (!allowed) return { status: 403, body: { error: "Insufficient permission." } };
  const rule = getRecordRule(table);
  if (!rule) return { status: 409, body: { error: "This workflow requires a dedicated approval action." } };

  const { data: current, error: readError } = await supabase.from(table).select(rule.stateColumn).eq("id", id).maybeSingle();
  const currentState = jsonObject(current)?.[rule.stateColumn];
  if (readError || typeof currentState !== "string") return { status: 404, body: { error: "Workflow record not found." } };
  let payload: Record<string, unknown>;
  try {
    payload = prepareTransition(table, currentState, status, extra, user.id, new Date().toISOString());
  } catch (error) {
    if (error instanceof WorkflowInputError) return { status: 409, body: { error: error.message } };
    throw error;
  }

  // Compare the state in the update itself so a stale read cannot overwrite a
  // competing transition. Full audit/outbox transactions still belong in SQL.
  const { data, error } = await supabase.from(table).update(payload).eq("id", id).eq(rule.stateColumn, currentState).select("*").maybeSingle();
  if (error) return { status: 400, body: { error: "Unable to update workflow." } };
  if (!data) return { status: 409, body: { error: "The record changed. Reload it before trying again." } };
  return { status: 200, body: { data } };
}
