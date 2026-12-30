const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function text(value: unknown, fallback: string, max = 800) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : fallback;
}

function date(value: unknown) {
  return typeof value === "string" && Number.isFinite(Date.parse(value)) ? value : null;
}

function optionalUuid(value: unknown) {
  return value == null ? null : typeof value === "string" && uuid.test(value) ? value : undefined;
}

export function adminExpenseRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Expense record unavailable");
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuid.test(row.id)) throw new Error("Expense record unavailable");
  const departmentId = optionalUuid(row.department_id), projectId = optionalUuid(row.project_id), documentId = optionalUuid(row.document_id);
  if (departmentId === undefined || projectId === undefined || documentId === undefined) throw new Error("Expense record unavailable");
  return { id: row.id, category: text(row.category, "Category not recorded", 120), description: text(row.description, "Description not recorded"), amount: row.amount, currency: row.currency, status: text(row.status, "Status not recorded", 80), incurredAt: date(row.incurred_at), createdAt: date(row.created_at), approvedAt: date(row.approved_at), departmentId, projectId, documentId };
}

export function adminAdjustmentRecord(value: unknown) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Adjustment record unavailable");
  const row = value as Record<string, unknown>;
  if (typeof row.id !== "string" || !uuid.test(row.id)) throw new Error("Adjustment record unavailable");
  const invoiceId = optionalUuid(row.invoice_id), projectId = optionalUuid(row.project_id);
  if (invoiceId === undefined || projectId === undefined) throw new Error("Adjustment record unavailable");
  return { id: row.id, type: text(row.adjustment_type, "Type not recorded", 120), amount: row.amount, currency: row.currency, reason: text(row.reason, "Reason not recorded"), status: text(row.status, "Status not recorded", 80), createdAt: date(row.created_at), approvedAt: date(row.approved_at), invoiceId, projectId };
}
