import test from "node:test";
import assert from "node:assert/strict";
import { authNextCookie, savedAuthNext, safeRedirectPath, postLoginPath, authRequestOrigin } from "../lib/auth-navigation.ts";

test("auth destination cookies preserve internal paths and clear missing or unsafe values", () => {
  const path = "/portal/documents?tab=recent#files";
  assert.equal(savedAuthNext(path), path);
  assert.equal(savedAuthNext(encodeURIComponent(path)), path);
  for (const value of ["https://other.example", "%2F%2Fother.example", "%", "a".repeat(2049)]) assert.equal(savedAuthNext(value), null);
  assert.match(authNextCookie(path, true), /Max-Age=600; SameSite=Lax; Secure$/);
  assert.doesNotMatch(authNextCookie(path, false), /Secure/);
  assert.match(authNextCookie(null, true), /meridian_auth_next=; Path=\/; Max-Age=0/);
  assert.match(authNextCookie("//other.example", true), /Max-Age=0/);
});

test("internal project and recovery destinations are preserved", () => {
  assert.equal(safeRedirectPath("/portal/projects/project-id?tab=files#recent"), "/portal/projects/project-id?tab=files#recent");
  assert.equal(safeRedirectPath("/reset-password"), "/reset-password");
});

test("external, backslash and control-character redirects are rejected", () => {
  for (const value of [null, "", "https://other.example", "//other.example", "/\\other.example", "/%5cother.example", "/%2f%2fother.example", "/\t/other.example", "/\n/other.example", "/%0d%0aLocation:other.example", " /portal"]) {
    assert.equal(safeRedirectPath(value), null, JSON.stringify(value));
  }
});

test("default workspace follows actual Admin access", () => {
  assert.equal(postLoginPath(null, true), "/admin");
  assert.equal(postLoginPath(null, false), "/portal");
  assert.equal(postLoginPath("//other.example", true), "/admin");
});

test("a requested Admin destination needs Admin access", () => {
  for (const path of ["/admin", "/admin?tab=projects", "/admin/projects/id", "/%61dmin/projects"]) {
    assert.equal(postLoginPath(path, false), "/portal");
    assert.equal(postLoginPath(path, true), path);
  }
  assert.equal(postLoginPath("/portal/documents", true), "/portal/documents");
  assert.equal(postLoginPath("/reset-password", false), "/reset-password");
});

test("local callbacks preserve the actual loopback cookie host", () => {
  assert.equal(authRequestOrigin("http://localhost:3100/auth/callback", "127.0.0.1:3100"), "http://127.0.0.1:3100");
  assert.equal(authRequestOrigin("http://localhost:3100/auth/callback", "other.example"), "http://localhost:3100");
  assert.equal(authRequestOrigin("http://localhost:3100/auth/callback", "localhost:3100@other.example"), "http://localhost:3100");
  assert.equal(authRequestOrigin("https://meridiansolutions.agency/auth/callback", "other.example"), "https://meridiansolutions.agency");
});

test("an explicitly configured canonical origin supports proxy deployments", () => {
  assert.equal(authRequestOrigin("http://localhost:3100/auth/complete", "127.0.0.1:3100", "https://staging.example"), "https://staging.example");
  assert.throws(() => authRequestOrigin("http://localhost", null, "javascript:alert(1)"));
});
