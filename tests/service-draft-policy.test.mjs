import test from "node:test";
import assert from "node:assert/strict";
import { prepareServiceDraft } from "../lib/service-draft-policy.ts";

const valid = {
  name: "Custom Workflow Platforms",
  slug: "custom-workflow-platforms",
  contactValue: "Workflow Platform",
  summary: "Purpose-built workflow platforms for teams with specific operating needs.",
  description: "We plan and build software around the real work your team needs to complete, with clear delivery stages and ownership.",
  order: "10",
  active: true,
  comingSoon: false,
};

test("service draft preparation normalizes text and returns a reviewed value without side effects", () => {
  const result = prepareServiceDraft({ ...valid, name: "  Custom Workflow Platforms  ", slug: "Custom-Workflow-Platforms", order: "10" });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.draft.name, "Custom Workflow Platforms");
    assert.equal(result.draft.slug, "custom-workflow-platforms");
    assert.equal(result.draft.order, 10);
  }
});

test("service draft rejects unsafe slugs, invalid order, empty listing state and unsupported claims lengths", () => {
  assert.match(prepareServiceDraft({ ...valid, slug: "../admin" }).error, /lowercase URL slug/);
  assert.match(prepareServiceDraft({ ...valid, order: "1.5" }).error, /whole number/);
  assert.match(prepareServiceDraft({ ...valid, active: false, comingSoon: false }).error, /active or mark it as coming soon/);
  assert.match(prepareServiceDraft({ ...valid, description: "too short" }).error, /public description/);
});
