import test from "node:test";
import assert from "node:assert/strict";
import { prepareProjectTemplate } from "../lib/project-template-preparation-policy.ts";

const complete = {
  title: "Client portal launch",
  service: "Web platform delivery",
  outcome: "Deliver a secure client portal with project updates and accessible billing records.",
  milestones: "Discovery and scope\nDesign review\nBuild and acceptance",
  tasks: "Confirm access boundaries\nReview responsive screens\nPrepare handover notes",
  teamRoles: "Primary project manager\nBackup project manager\nProduct designer\nDelivery engineer",
  acceptanceCriteria: "All agreed portal pages work at supported screen sizes\nClient can access only their own project records",
  handoffChecklist: "Share approved operating guide\nTransfer agreed source and credentials securely",
  clientVisibility: "Share approved milestone names, dates and client-ready updates only.",
  versionNote: "Initial outline for structured delivery planning.",
};

test("project template preparation normalizes structured outlines without project assignments", () => {
  const result = prepareProjectTemplate({ ...complete, title: "  Client portal launch  ", milestones: " Discovery and scope \n\nDesign review" });
  assert.deepEqual(result, {
    ok: true,
    draft: {
      title: "Client portal launch",
      service: complete.service,
      outcome: complete.outcome,
      milestones: ["Discovery and scope", "Design review"],
      tasks: ["Confirm access boundaries", "Review responsive screens", "Prepare handover notes"],
      teamRoles: ["Primary project manager", "Backup project manager", "Product designer", "Delivery engineer"],
      acceptanceCriteria: ["All agreed portal pages work at supported screen sizes", "Client can access only their own project records"],
      handoffChecklist: ["Share approved operating guide", "Transfer agreed source and credentials securely"],
      clientVisibility: complete.clientVisibility,
      versionNote: complete.versionNote,
    },
  });
});

test("project template preparation rejects missing and oversized outline items", () => {
  assert.equal(prepareProjectTemplate({ ...complete, milestones: "" }).ok, false);
  assert.equal(prepareProjectTemplate({ ...complete, milestones: Array.from({ length: 13 }, (_, index) => `Milestone ${index + 1}`).join("\n") }).ok, false);
  assert.equal(prepareProjectTemplate({ ...complete, tasks: "Review design\nreview design" }).ok, false);
  assert.equal(prepareProjectTemplate({ ...complete, teamRoles: "x".repeat(101) }).ok, false);
  assert.equal(prepareProjectTemplate({ ...complete, acceptanceCriteria: "" }).ok, false);
  assert.equal(prepareProjectTemplate({ ...complete, handoffChecklist: Array.from({ length: 13 }, (_, index) => `Handoff item ${index + 1}`).join("\n") }).ok, false);
  assert.equal(prepareProjectTemplate({ ...complete, title: "x" }).ok, false);
});
