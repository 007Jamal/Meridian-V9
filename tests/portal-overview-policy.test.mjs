import test from "node:test";
import assert from "node:assert/strict";
import { clientMeeting, clientMinutes, clientReferral, meetingScopeFilter, meetingTimeLabel, paymentReference, paymentReturnRecord, paymentStatus, receiptStatus, safeMeetingUrl, projectPreview } from "../lib/portal-overview-policy.ts";
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const scope = { userId: id(2), organizations: [id(1100)], projects: [id(950)] };
test("payment returns validate references and require both account and invoice identity", () => {
  assert.equal(paymentReference("invoice_123-test.ref:2"), "invoice_123-test.ref:2");
  for (const value of ["",["ref"],"x".repeat(201),"https://example.invalid", "ref\n"]) assert.equal(paymentReference(value), null);
  const record = { id: id(870), client_id: id(2), invoice_id: id(850), provider_reference: "offline_ref", metadata: "SECRET" };
  assert.deepEqual(paymentReturnRecord(record, id(2), "offline_ref"), { id: id(870), invoiceId: id(850) });
  assert.throws(() => paymentReturnRecord({ ...record, client_id: id(4) }, id(2), "offline_ref"));
  assert.throws(() => paymentReturnRecord({ ...record, invoice_id: null }, id(2), "offline_ref"));
});
test("payment status describes stored evidence without claiming provider settlement or confirming a pending record", () => {
  assert.deepEqual(paymentStatus("successful"), { label: "Recorded successful", terminal: true });
  assert.equal(paymentStatus("pending").terminal, false);
  assert.equal(paymentStatus("__proto__").label, "Status update pending");
  assert.equal(paymentStatus("refunded").label, "Refund recorded");
  assert.equal(receiptStatus("voided"), "Voided"); assert.equal(receiptStatus("constructor"), "Status update pending");
});
test("referral projections omit unsupported currency amounts and another client's project identity", () => {
  const result = clientReferral({ id: id(2800), referrer_id: id(2), status: "paid", created_at: "2026-02-01T00:00:00Z", paid_at: "2026-02-03T00:00:00Z", amount: "9007199254740993.01", referred_project_id: "PRIVATE-PROJECT", internal: "SECRET" }, id(2));
  assert.equal(result.status, "Payout recorded");
  assert.equal(clientReferral({ id: id(2800), referrer_id: id(2), status: "  PAID  ", created_at: "2026-02-01T00:00:00Z", paid_at: null }, id(2)).status, "Payout recorded");
  assert.equal(result.createdAt, "2026-02-01T00:00:00Z");
  for (const hidden of ["9007199254740993.01","PRIVATE-PROJECT","SECRET"]) assert.equal(JSON.stringify(result).includes(hidden), false);
  assert.throws(() => clientReferral({ id: id(2800), referrer_id: id(4) }, id(2)));
  for (const fields of [{ created_at: "invalid" }, { paid_at: "invalid" }, { status: "s".repeat(81) }]) assert.throws(() => clientReferral({ id: id(2800), referrer_id: id(2), status: "paid", created_at: "2026-02-01T00:00:00Z", paid_at: null, ...fields }, id(2)));
});
test("meeting scope requires current organization and project authority even for a direct billing contact", () => {
  const meeting = { id: id(2700), client_id: id(2), organization_id: null, project_id: id(950), title: "Review", status: "scheduled", starts_at: "2030-06-14T10:00:00Z", ends_at: "2030-06-14T11:00:00Z", timezone: "Africa/Lagos", meeting_url: "https://meet.example.invalid/call", internal_notes: "SECRET" };
  const result = clientMeeting(meeting, scope); assert.equal(result.join, "https://meet.example.invalid/call");
  const normalized = clientMeeting({ ...meeting, status: " In Progress " }, scope);
  assert.equal(normalized.status, "In progress"); assert.equal(normalized.join, "https://meet.example.invalid/call");
  assert.equal(JSON.stringify(result).includes("SECRET"), false);
  for (const fields of [{ organization_id: id(1101) }, { project_id: id(965) }, { timezone: "Not/AZone" }, { ends_at: "bad" }]) assert.throws(() => clientMeeting({ ...meeting, ...fields }, scope));
  assert.equal(clientMeeting({ ...meeting, status: "cancelled" }, scope).join, null);
  for (const meeting_url of ["javascript:alert(1)", "https://user:pass@example.invalid/call", "http://example.invalid"]) assert.equal(clientMeeting({ ...meeting, meeting_url }, scope).join, null);
  assert.throws(() => meetingScopeFilter({ ...scope, projects: ["bad)"] }));
});
test("meeting links allow HTTPS without embedded credentials only", () => {
  assert.equal(safeMeetingUrl("https://meet.example.invalid/call"), "https://meet.example.invalid/call");
  for (const value of [null, {}, "javascript:alert(1)", "http://meet.example.invalid/call", "https://user:pass@meet.example.invalid/call", "x".repeat(2049)]) assert.equal(safeMeetingUrl(value), null);
});
test("meeting time formatting does not fall back to a server-local timezone", () => {
  assert.equal(meetingTimeLabel("2030-06-14T10:00:00Z", "Africa/Lagos"), new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: "Africa/Lagos" }).format(new Date("2030-06-14T10:00:00Z")));
  for (const [value, timezone] of [["bad", "Africa/Lagos"], ["2030-06-14T10:00:00Z", "Not/AZone"], ["2030-06-14T10:00:00Z", null]]) assert.equal(meetingTimeLabel(value, timezone), "Meeting time unavailable");
});
test("minutes must be approved, client-visible and attached to the authorized parent", () => {
  const minutes = { id: id(2750), meeting_id: id(2700), client_visible: true, status: "published", summary: "Agreed plan", discussion_points: "SECRET", approved_by: "SECRET" };
  assert.equal(JSON.stringify(clientMinutes(minutes, id(2700))).includes("SECRET"), false);
  for (const fields of [{ client_visible: false }, { status: "draft" }, { meeting_id: id(2701) }]) assert.throws(() => clientMinutes({ ...minutes, ...fields }, id(2700)));
});
test("project previews do not invent progress, totals or internal next actions", () => {
  const result = projectPreview({ id: id(950), title: "Delivery", status: "finance_internal_route", next_action: "SECRET", internal_status_explanation: "SECRET" });
  assert.equal(result.progress, null); assert.equal(result.nextAction, null); assert.equal(result.status, "Update pending");
  assert.equal(JSON.stringify(result).includes("SECRET"), false);
});
