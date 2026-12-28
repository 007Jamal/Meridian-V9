import test from "node:test";
import assert from "node:assert/strict";
import { prepareBlogDraft } from "../lib/blog-draft-policy.ts";

const valid = { title: "Designing useful client software", slug: "designing-useful-client-software", excerpt: "A practical overview of how teams can shape software around real client workflows and maintain clear delivery decisions.", content: "A useful software project begins with a clear view of the work people need to do. Teams can map important paths, test assumptions and make delivery choices with client context. This article expands on those practices and the details that help products remain understandable as they grow." };

test("blog draft creates a canonical path from validated public fields", () => {
  const result = prepareBlogDraft({ ...valid, slug: "Designing-Useful-Client-Software" });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.draft.canonicalPath, "/blog/designing-useful-client-software");
});

test("blog draft rejects unsafe paths and content outside bounds", () => {
  assert.match(prepareBlogDraft({ ...valid, slug: "//external.example" }).error, /lowercase URL slug/);
  assert.match(prepareBlogDraft({ ...valid, excerpt: "too short" }).error, /search description/);
  assert.match(prepareBlogDraft({ ...valid, content: "short" }).error, /article body/);
});
