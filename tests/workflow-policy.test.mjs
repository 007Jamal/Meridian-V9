import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  getRecordRule, getEditStateFilter, recordRules, prepareRecordWrite, prepareTransition, parseRecordWrite,
  WorkflowInputError,
} from "../lib/workflow-policy.ts";

const actor = "00000000-0000-4000-8000-000000000001";
const timestamp = "2026-01-10T00:00:00Z";
const schema = JSON.parse(readFileSync(new URL("../supabase/baseline/api-schema.json", import.meta.url), "utf8"));

test("business write contracts use columns present in recovered schema", () => {
  for (const [table, rule] of Object.entries(recordRules)) {
    const columns = schema.tables[table]?.columns;
    assert.ok(columns, table);
    for (const field of [...rule.fields, rule.stateColumn, ...(rule.actorColumn ? [rule.actorColumn] : [])]) {
      assert.ok(Object.hasOwn(columns, field), `${table}.${field} missing from recovered schema`);
    }
  }
});

test("activation uses activation_status and records server approval evidence", () => {
  const create = prepareRecordWrite("client_activation_records", { profile_id: actor }, "create", actor);
  assert.equal(create.activation_status, "pending");
  assert.equal(Object.hasOwn(create, "status"), false);
  const approved = prepareTransition("client_activation_records", "pending", "approved", {}, actor, timestamp);
  assert.deepEqual(approved, { activation_status: "approved", approved_by: actor, approved_at: timestamp });
});

test("expense submission uses submitted_by rather than a nonexistent requested_by", () => {
  const payload = prepareRecordWrite("expenses", { amount: 120, description: "Hosting" }, "create", actor);
  assert.equal(payload.status, "pending");
  assert.equal(payload.submitted_by, actor);
  assert.equal(Object.hasOwn(payload, "requested_by"), false);
});

test("creation cannot skip approval, settlement or signature states", () => {
  for (const [table, status] of [["invoices", "paid"], ["refunds", "completed"], ["proposals", "accepted"], ["agreements", "accepted"], ["projects", "completed"], ["client_activation_records", "approved"]]) {
    assert.throws(() => prepareRecordWrite(table, { status }, "create", actor), WorkflowInputError, table);
  }
  assert.equal(prepareRecordWrite("proposals", { status: "draft", title: "Proposal" }, "create", actor).created_by, actor);
});

test("ordinary editing cannot forge state, actor evidence, ownership or document identity", () => {
  for (const fields of [{ status: "paid" }, { approved_by: actor }, { paid_at: timestamp }, { client_id: actor }, { invoice_number: "reused" }, { deposit_paid: true }]) {
    assert.throws(() => prepareRecordWrite("invoices", fields, "update", actor), WorkflowInputError);
  }
  assert.deepEqual(prepareRecordWrite("invoices", { notes: "Call client" }, "update", actor), { notes: "Call client" });
});

test("issued and accepted commercial terms are excluded from ordinary editing", () => {
  for (const table of ["proposals", "agreements", "invoices"]) {
    const filter = getEditStateFilter(table);
    assert.equal(filter.column, "status");
    assert.equal(filter.mustBeUnissued, true);
    assert.ok(filter.states.includes("draft"));
    for (const state of ["issued", "accepted", "paid", "superseded"]) assert.equal(filter.states.includes(state), false);
  }
  assert.equal(getEditStateFilter("constructor"), null);
});

test("extra fields cannot replace validated transition state or trusted actor", () => {
  for (const fields of [{ status: "paid" }, { approved_by: "another-user" }, { amount: 0 }, { id: actor }, []]) {
    assert.throws(() => prepareTransition("expenses", "pending", "approved", fields, actor, timestamp), WorkflowInputError);
  }
  assert.deepEqual(prepareTransition("expenses", "pending", "approved", {}, actor, timestamp), { status: "approved", approved_by: actor, approved_at: timestamp });
});

test("invalid and terminal-state transitions are rejected", () => {
  for (const [table, current, next] of [["proposals", "draft", "accepted"], ["agreements", "superseded", "accepted"], ["refunds", "completed", "processing"], ["projects", "constructor", "completed"]]) {
    assert.throws(() => prepareTransition(table, current, next, {}, actor, timestamp), WorkflowInputError);
  }
});

test("generic project transitions cannot claim completion without recorded client review", () => {
  for (const current of ["in_progress", "ready_for_client_review", "launched"]) {
    assert.throws(
      () => prepareTransition("projects", current, "completed", {}, actor, timestamp),
      error => error instanceof WorkflowInputError && /recorded client review/.test(error.message),
      current,
    );
  }
  assert.ok(prepareTransition("projects", "in_progress", "ready_for_client_review", {}, actor, timestamp));
});

test("unsupported permission approval cannot be simulated as a status-only update", () => {
  assert.throws(() => prepareTransition("permission_requests", "pending", "approved", {}, actor, timestamp), WorkflowInputError);
});

test("financial settlement and issuance require their dedicated operations", () => {
  for (const [table, current, next] of [["invoices", "issued", "paid"], ["invoices", "issued", "partially_paid"], ["invoices", "approved", "issued"], ["refunds", "processing", "completed"]]) {
    assert.throws(() => prepareTransition(table, current, next, {}, actor, timestamp), WorkflowInputError);
  }
});

test("Admin workflow editing cannot fabricate a client's response", () => {
  for (const table of ["proposals", "agreements"]) {
    assert.throws(() => prepareTransition(table, "issued", "accepted", {}, actor, timestamp), WorkflowInputError);
    assert.throws(() => prepareTransition(table, "issued", "declined", {}, actor, timestamp), WorkflowInputError);
  }
});

test("each generated transition payload uses real columns", () => {
  for (const [table, current, next] of [["proposals", "internal_review", "issued"], ["agreements", "draft", "issued"], ["refunds", "pending_approval", "approved"], ["expenses", "pending", "approved"], ["leave_records", "pending", "approved"], ["change_requests", "under_review", "approved"], ["support_cases", "in_progress", "resolved"]]) {
    for (const key of Object.keys(prepareTransition(table, current, next, {}, actor, timestamp))) {
      assert.ok(Object.hasOwn(schema.tables[table].columns, key), `${table}.${key}`);
    }
  }
});

test("support reopening clears current resolution while retaining audit history separately", () => {
  assert.deepEqual(prepareTransition("support_cases", "resolved", "open", {}, actor, timestamp), { status: "open", resolved_by: null, resolved_at: null });
});

test("malformed payloads produce validation errors and prototype names are not resources", () => {
  for (const input of [null, [], "text"]) assert.equal(parseRecordWrite("projects", input, "create", actor).ok, false);
  assert.equal(getRecordRule("constructor"), undefined);
  assert.equal(getRecordRule("__proto__"), undefined);
});
