import test from "node:test";
import assert from "node:assert/strict";
import { parseContactFields } from "../lib/contact-request-policy.ts";

test("contact field parser trims valid fields and fills omitted optional values", () => {
  const result = parseContactFields({ name: "  Amina  ", email: " AMINA@example.com " });
  assert.deepEqual(result, {
    name: "Amina", email: "AMINA@example.com", business: "", what: "", budget: "",
    timeline: "", more: "", hear: "", turnstileToken: "",
  });
});

test("contact field parser rejects values over their limit instead of truncating them", () => {
  assert.equal(parseContactFields({ name: "A".repeat(121), email: "amina@example.com" }), null);
  assert.equal(parseContactFields({ name: "Amina", email: "amina@example.com", more: "x".repeat(5001) }), null);
});

test("contact field parser rejects non-string values for recognized fields", () => {
  assert.equal(parseContactFields({ name: "Amina", email: "amina@example.com", business: { name: "Studio" } }), null);
  assert.equal(parseContactFields({ name: "Amina", email: "amina@example.com", turnstileToken: 42 }), null);
});
