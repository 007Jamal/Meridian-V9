import test from "node:test";
import assert from "node:assert/strict";
import { cookiePreferenceSchemaVersion, cookiePreferencesRecord, makeCookiePreferences, parseCookiePreferences } from "../lib/cookie-preferences-policy.ts";

test("cookie preferences use a versioned, bounded local record without legal-acceptance claims", () => {
  const record = makeCookiePreferences(true, new Date("2026-02-01T00:00:00Z"));
  assert.deepEqual(record, { schemaVersion: cookiePreferenceSchemaVersion, essential: true, analytics: true, updatedAt: "2026-02-01T00:00:00.000Z" });
  assert.deepEqual(parseCookiePreferences(JSON.stringify(record)), record);
  assert.equal(parseCookiePreferences(null), null);
  assert.equal(parseCookiePreferences("not-json"), null);
  assert.equal(parseCookiePreferences(JSON.stringify({ essential: true, analytics: false, date: record.updatedAt })), null);
  assert.equal(cookiePreferencesRecord({ ...record, schemaVersion: cookiePreferenceSchemaVersion + 1 }), null);
  for (const fields of [{ essential: false }, { analytics: "yes" }, { updatedAt: "bad" }]) assert.equal(cookiePreferencesRecord({ ...record, ...fields }), null);
  assert.throws(() => makeCookiePreferences(true, new Date("invalid")));
});
