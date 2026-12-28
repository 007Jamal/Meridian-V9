import test from "node:test";
import assert from "node:assert/strict";
import { activeConversationIds, clientConversation, clientMessage, clientNotification, conversationContextFilter, notificationView, preparePortalMessage, safeNotificationPath } from "../lib/portal-communication-policy.ts";
const id = n => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const scope = { userId: id(2), members: [id(1700)], organizations: [id(1100)], projects: [id(950)] };
test("conversation membership requires the authenticated profile and an explicit current membership", () => {
  const member = { conversation_id: id(1700), profile_id: id(2), left_at: null };
  assert.deepEqual(activeConversationIds([member], id(2)), [id(1700)]);
  for (const fields of [{ profile_id: id(4) }, { left_at: "2026-01-01" }, { conversation_id: "bad" }]) assert.throws(() => activeConversationIds([{ ...member, ...fields }], id(2)));
  assert.throws(() => activeConversationIds([{ conversation_id: id(1700), profile_id: id(2) }], id(2)));
  assert.throws(() => activeConversationIds([member, member], id(2)));
  assert.throws(() => conversationContextFilter({ ...scope, projects: ["bad)"] }));
});
test("client threads require project and organization scope and exclude internal conversation types", () => {
  const record = { id: id(1700), conversation_type: "project", project_id: id(950), client_organization_id: null, status: "open", title: "Client thread", priority: "SECRET", created_by: "SECRET" };
  assert.equal(clientConversation(record, scope).canReply, true);
  assert.equal(clientConversation({ ...record, status: " OPEN " }, scope).canReply, true);
  assert.equal(clientConversation({ ...record, status: " OPEN " }, scope).status, "Open");
  assert.equal(JSON.stringify(clientConversation(record, scope)).includes("SECRET"), false);
  for (const fields of [{ conversation_type: "internal_dm" }, { project_id: id(965) }, { client_organization_id: id(1101) }, { id: id(1701) }, { project_id: null }]) assert.throws(() => clientConversation({ ...record, ...fields }, scope));
  assert.equal(clientConversation({ ...record, status: "closed" }, scope).canReply, false);
  assert.equal(clientConversation({ ...record, status: "__proto__" }, scope).status, "Update pending");
  assert.equal(clientConversation({ ...record, status: "__proto__" }, scope).canReply, false);
});
test("message projections remove deleted contents and sender identities and reject foreign or internal messages", () => {
  const record = { id: id(2000), conversation_id: id(1700), sender_id: id(1), body: "A client update", message_type: "message", deleted_at: null, edited_at: null, parent_message_id: "SECRET", staff_route: "SECRET" };
  assert.equal(clientMessage(record, id(1700), id(2)).own, false);
  assert.equal(JSON.stringify(clientMessage(record, id(1700), id(2))).includes(id(1)), false);
  const removed = clientMessage({ ...record, body: "DELETED-SECRET", deleted_at: "2026-01-01" }, id(1700), id(2));
  assert.equal(removed.body, "This message was removed."); assert.equal(JSON.stringify(removed).includes("SECRET"), false);
  assert.throws(() => clientMessage({ ...record, conversation_id: id(1701) }, id(1700), id(2)));
  assert.throws(() => clientMessage({ ...record, message_type: "internal_note" }, id(1700), id(2)));
  assert.throws(() => clientMessage({ ...record, deleted_at: undefined }, id(1700), id(2)));
});
test("notification actions only reach known local Portal routes and discard action query payloads", () => {
  assert.equal(safeNotificationPath(`/portal/projects/${id(950)}?next=https://other.invalid/#private`), `/portal/projects/${id(950)}`);
  assert.equal(safeNotificationPath("/portal/profile/preferences"), "/portal/profile/preferences");
  for (const path of ["https://other.invalid", "javascript:alert(1)", "//other.invalid/portal", "/admin", "/api/notifications", "/portal/../admin", "/portal/%2e%2e/admin", "/portal\\admin", "/portal/projects/not-an-id", "/portal/messages/new", "/portal\n"]) assert.equal(safeNotificationPath(path), null);
});
test("notifications require the recipient and current visibility while preserving actual stored read state", () => {
  const record = { id: id(1800), recipient_id: id(2), title: "Update", body: "Your project has an update.", priority: "urgent", read_at: null, dismissed_at: null, related_entity_id: "SECRET", notification_type: "SECRET" };
  const result = clientNotification(record, id(2));
  assert.equal(result.read, false); assert.equal(result.priority, "Urgent"); assert.equal(JSON.stringify(result).includes("SECRET"), false);
  assert.equal(clientNotification({ ...record, read_at: "2026-01-01" }, id(2)).read, true);
  for (const fields of [{ recipient_id: id(4) }, { dismissed_at: "2026-01-01" }, { read_at: undefined }]) assert.throws(() => clientNotification({ ...record, ...fields }, id(2)));
  assert.equal(notificationView(["unread"]), "all"); assert.equal(notificationView("unread"), "unread");
});
test("message preparation bounds and trims content without inventing sender, membership or delivery evidence", () => {
  assert.equal(preparePortalMessage(" ").ok, false); assert.equal(preparePortalMessage("x".repeat(4001)).ok, false);
  assert.deepEqual(preparePortalMessage(" Hello Meridian "), { ok: true, body: "Hello Meridian" });
});
