import test from "node:test";
import assert from "node:assert/strict";
import { prepareAdminMeetingDraft } from "../lib/admin-meeting-preparation-policy.ts";

const projectId = "00000000-0000-4000-8000-000000000950";
const valid = {
  title: "  Delivery review  ", projectId, meetingType: "review", provider: "zoom",
  startsAtLocal: "2026-06-14T10:00", endsAtLocal: "2026-06-14T11:00", timezone: "Africa/Lagos",
  meetingUrl: "https://meet.example.invalid/review", agenda: " Review the delivery checklist. ",
};

test("Admin meeting preparation trims bounded text and retains local wall-clock context", () => {
  assert.deepEqual(prepareAdminMeetingDraft(valid, [projectId]), {
    ok: true,
    draft: {
      title: "Delivery review", projectId, meetingType: "review", provider: "zoom",
      startsAtLocal: "2026-06-14T10:00", endsAtLocal: "2026-06-14T11:00", timezone: "Africa/Lagos",
      meetingUrl: "https://meet.example.invalid/review", agenda: "Review the delivery checklist.",
    },
  });
});

test("Admin meeting preparation rejects invalid scope, type, provider and times", () => {
  assert.equal(prepareAdminMeetingDraft({ ...valid, projectId: "00000000-0000-4000-8000-000000000951" }, [projectId]).ok, false);
  assert.equal(prepareAdminMeetingDraft({ ...valid, meetingType: "billing" }, [projectId]).ok, false);
  assert.equal(prepareAdminMeetingDraft({ ...valid, provider: "unknown" }, [projectId]).ok, false);
  assert.equal(prepareAdminMeetingDraft({ ...valid, startsAtLocal: "2026-02-30T10:00" }, [projectId]).ok, false);
  assert.equal(prepareAdminMeetingDraft({ ...valid, endsAtLocal: "2026-06-14T09:59" }, [projectId]).ok, false);
  assert.equal(prepareAdminMeetingDraft({ ...valid, timezone: "Not/AZone" }, [projectId]).ok, false);
});

test("Admin meeting preparation rejects unsafe links and oversized content", () => {
  assert.equal(prepareAdminMeetingDraft({ ...valid, meetingUrl: "http://meet.example.invalid/review" }, [projectId]).ok, false);
  assert.equal(prepareAdminMeetingDraft({ ...valid, meetingUrl: "https://user:password@meet.example.invalid" }, [projectId]).ok, false);
  assert.equal(prepareAdminMeetingDraft({ ...valid, title: "x".repeat(161) }, [projectId]).ok, false);
  assert.equal(prepareAdminMeetingDraft({ ...valid, agenda: "x".repeat(5001) }, [projectId]).ok, false);
});
