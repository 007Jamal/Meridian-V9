import test from "node:test";
import assert from "node:assert/strict";
import { adminAdjustmentRecord, adminExpenseRecord } from "../lib/admin-ledger-policy.ts";

const id = "00000000-0000-4000-8000-000000000001";

test("expense projection keeps bounded review fields and excludes actor evidence", () => {
  const row = adminExpenseRecord({ id, category: "hosting", description: "Annual service charge", amount: "25.50", currency: "USD", status: "pending", incurred_at: "2026-01-01", created_at: "2026-01-02T00:00:00Z", approved_at: null, department_id: id, project_id: null, document_id: id, submitted_by: "SUBMITTER-SECRET", approved_by: "APPROVER-SECRET" });
  assert.deepEqual(row, { id, category: "hosting", description: "Annual service charge", amount: "25.50", currency: "USD", status: "pending", incurredAt: "2026-01-01", createdAt: "2026-01-02T00:00:00Z", approvedAt: null, departmentId: id, projectId: null, documentId: id });
  assert.equal("approvedBy" in row, false);
  assert.equal("submittedBy" in row, false);
});

test("adjustment projection retains reason and links but omits actors", () => {
  const row = adminAdjustmentRecord({ id, adjustment_type: "credit", amount: "12.50", currency: "USD", reason: "Correction", status: "recorded", created_at: "2026-01-01T00:00:00Z", invoice_id: id, project_id: null, approved_by: "APPROVER-SECRET", requested_by: "REQUESTER-SECRET" });
  assert.deepEqual(row, { id, type: "credit", amount: "12.50", currency: "USD", reason: "Correction", status: "recorded", createdAt: "2026-01-01T00:00:00Z", approvedAt: null, invoiceId: id, projectId: null });
  assert.equal("approvedBy" in row, false);
});

test("malformed expense and adjustment relationships fail closed", () => {
  assert.throws(() => adminExpenseRecord({ id, project_id: "bad" }));
  assert.throws(() => adminAdjustmentRecord({ id, invoice_id: "bad" }));
});
