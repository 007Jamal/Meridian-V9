import test from "node:test";
import assert from "node:assert/strict";
import { preparePublicConsultation } from "../lib/public-consultation-preparation-policy.ts";

const valid = { name: "Amina Yusuf", email: " Amina@Example.com " };

test("guest consultation preparation validates contact context and normalizes email", () => {
  const result = preparePublicConsultation(valid);
  assert.deepEqual(result, { ok: true, draft: { name: "Amina Yusuf", email: "amina@example.com" } });
});

test("guest consultation preparation rejects invalid identity", () => {
  assert.equal(preparePublicConsultation({ ...valid, name: "A" }).ok, false);
  assert.equal(preparePublicConsultation({ ...valid, email: "not-an-email" }).ok, false);
});
