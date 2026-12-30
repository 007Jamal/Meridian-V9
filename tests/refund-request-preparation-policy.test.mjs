import test from "node:test";
import assert from "node:assert/strict";
import { refundRequestDraftMarkdown, reviewRefundRequestDraft } from "../lib/refund-request-preparation-policy.ts";

test("refund preparation accepts exact positive amounts bounded by the recorded payment", () => {
  const result = reviewRefundRequestDraft({ requestType: "full", amount: " 0.30 ", reason: "The service was charged twice for this invoice." }, "0.30");
  assert.deepEqual(result, { ok: true, draft: { requestType: "full", amount: "0.30", reason: "The service was charged twice for this invoice." } });
  assert.equal(reviewRefundRequestDraft({ requestType: "partial", amount: "9007199254740993.01", reason: "The request concerns a duplicate settlement." }, "9007199254740993.02").ok, true);
});

test("refund preparation rejects zero, malformed, negative and overpayment amounts exactly", () => {
  for (const amount of ["0", "0.000", "-1", "1e2", "1.001"]) {
    assert.equal(reviewRefundRequestDraft({ requestType: "partial", amount, reason: "Please review this payment and return the requested amount." }, "1.00").ok, false, amount);
  }
  assert.equal(reviewRefundRequestDraft({ requestType: "partial", amount: "0.30", reason: "Please review this payment and return the requested amount." }, "0.29").ok, false);
  assert.equal(reviewRefundRequestDraft({ requestType: "full", amount: "0.29", reason: "Please review this payment and return the requested amount." }, "0.30").ok, false);
  assert.equal(reviewRefundRequestDraft({ requestType: "partial", amount: "0.30", reason: "Please review this payment and return the requested amount." }, "0.30").ok, false);
});

test("refund preparation requires a bounded explanation and valid payment amount", () => {
  assert.equal(reviewRefundRequestDraft({ requestType: "full", amount: "1.00", reason: "Too short" }, "1.00").ok, false);
  assert.equal(reviewRefundRequestDraft({ requestType: "full", amount: "1.00", reason: "x".repeat(1001) }, "1.00").ok, false);
  assert.equal(reviewRefundRequestDraft({ requestType: "full", amount: "1.00", reason: "Please review this payment and return the requested amount." }, "1e2").ok, false);
});

test("refund review copy includes exact payment context and cannot imply submission or repayment", () => {
  const markdown = refundRequestDraftMarkdown({
    invoiceNumber: "INV-42",
    paymentId: "payment-record-42",
    paymentAmount: "0.30",
    currency: "NGN",
    recordedStatus: "Recorded status",
    draft: { requestType: "partial", amount: "0.20", reason: "The recorded payment appears to include a duplicate charge." },
  });
  assert.match(markdown, /Local draft only/);
  assert.match(markdown, /not submitted, approved or processed/);
  assert.match(markdown, /not evidence that funds were returned/);
  assert.match(markdown, /\*\*Invoice:\*\* INV-42/);
  assert.match(markdown, /\*\*Payment record:\*\* payment-record-42/);
  assert.match(markdown, /\*\*Requested amount:\*\* 0\.20 NGN/);
  assert.match(markdown, /The recorded payment appears to include a duplicate charge\./);
});
