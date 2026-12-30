import test from "node:test";
import assert from "node:assert/strict";
import { prepareProjectChangeResponse } from "../lib/project-change-response-preparation-policy.ts";

const id = "00000000-0000-4000-8000-000000000002";
const other = "00000000-0000-4000-8000-000000000003";
const valid = { requestIds: [id], requestId: id, direction: "request_information", clientExplanation: "Please clarify the reporting fields you need.", internalRationale: "This detail is needed before estimating delivery impact.", nextAction: "Ask the client for sample fields." };

test("change response preparation validates project request scope and separates decision from communication", () => {
  const result = prepareProjectChangeResponse(valid);
  assert.equal(result.ok, true);
  assert.deepEqual(result.draft, { requestId: id, direction: "request_information", clientExplanation: "Please clarify the reporting fields you need.", internalRationale: "This detail is needed before estimating delivery impact.", nextAction: "Ask the client for sample fields." });
});

test("change response preparation rejects foreign requests and incomplete or oversized content", () => {
  assert.equal(prepareProjectChangeResponse({ ...valid, requestId: other }).ok, false);
  assert.equal(prepareProjectChangeResponse({ ...valid, requestIds: [id, id] }).ok, false);
  assert.equal(prepareProjectChangeResponse({ ...valid, direction: "approve" }).ok, false);
  assert.equal(prepareProjectChangeResponse({ ...valid, clientExplanation: "short" }).ok, false);
  assert.equal(prepareProjectChangeResponse({ ...valid, internalRationale: " " }).ok, false);
  assert.equal(prepareProjectChangeResponse({ ...valid, nextAction: "x" }).ok, false);
});
