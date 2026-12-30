import test from "node:test";
import assert from "node:assert/strict";
import { prepareTeamProfileDraft } from "../lib/team-profile-draft-policy.ts";

test("team profile draft trims only public display fields and keeps a bounded order", () => {
  const result = prepareTeamProfileDraft({ name: "  Ada Example ", title: " Product Designer  ", order: "12" });
  assert.equal(result.ok, true);
  if (result.ok) assert.deepEqual(result.draft, { name: "Ada Example", title: "Product Designer", order: 12 });
});

test("team profile draft rejects missing public fields and non-integer order", () => {
  assert.match(prepareTeamProfileDraft({ name: "A", title: "Designer", order: "0" }).error, /public name/);
  assert.match(prepareTeamProfileDraft({ name: "Ada Example", title: " ", order: "0" }).error, /public title/);
  assert.match(prepareTeamProfileDraft({ name: "Ada Example", title: "Designer", order: "1.2" }).error, /whole number/);
});
