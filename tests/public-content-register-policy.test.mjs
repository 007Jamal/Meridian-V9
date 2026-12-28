import test from "node:test";
import assert from "node:assert/strict";
import { teamProfileRegisterRow, testimonialRegisterRow } from "../lib/public-content-register-policy.ts";

const id = "00000000-0000-4000-8000-000000000017";

test("team profile register keeps only bounded public review fields", () => {
  const row = teamProfileRegisterRow({ id, name: " Ada Example ", title: " Product Designer ", is_published: false, salary: "PRIVATE", profile_id: "HR-PRIVATE" });
  assert.deepEqual(row, { id, name: "Ada Example", title: "Product Designer", is_published: false });
  for (const fields of [{ id: "bad" }, { name: "   " }, { name: "n".repeat(101) }, { title: "t".repeat(121) }, { is_published: "false" }]) {
    assert.throws(() => teamProfileRegisterRow({ id, name: "Ada Example", title: "Designer", is_published: true, ...fields }));
  }
});

test("testimonial register bounds text, allows anonymous attribution and validates timestamps", () => {
  assert.deepEqual(testimonialRegisterRow({ id, client_name: null, status: "pending", created_at: null, consent_document_id: "PRIVATE", private_notes: "PRIVATE" }), {
    id, client_name: null, status: "pending", created_at: null,
  });
  const row = testimonialRegisterRow({ id, client_name: " Client ", status: " approved ", created_at: "2026-03-01T12:00:00Z" });
  assert.deepEqual(row, { id, client_name: "Client", status: "approved", created_at: "2026-03-01T12:00:00Z" });
  for (const fields of [{ id: "bad" }, { client_name: "c".repeat(101) }, { status: "s".repeat(81) }, { created_at: "not-a-date" }, { status: "  " }]) {
    assert.throws(() => testimonialRegisterRow({ id, client_name: "Client", status: "pending", created_at: null, ...fields }));
  }
});
