export const invitationRoles = ["client", "staff", "admin"] as const;
export const invitationRelationships = ["client", "employee", "contractor"] as const;
export type InvitationRole = typeof invitationRoles[number];
export type InvitationRelationship = typeof invitationRelationships[number];
export type InvitationDraft = { email: string; role: InvitationRole; relationship: InvitationRelationship; reason: string };

const emailPattern = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/;

export function reviewInvitationDraft(input: unknown, currentEmail: string | null | undefined) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false as const, error: "Complete the invitation fields before review." };
  const source = input as Record<string, unknown>;
  const email = typeof source.email === "string" ? source.email.trim().toLowerCase() : "";
  if (email.length > 254 || !emailPattern.test(email)) return { ok: false as const, error: "Enter a valid recipient email address." };
  if (currentEmail?.trim().toLowerCase() === email) return { ok: false as const, error: "You cannot prepare an invitation for your own current account." };
  if (typeof source.role !== "string" || !invitationRoles.includes(source.role as InvitationRole)) {
    return { ok: false as const, error: "Choose client, staff or admin. super_admin invitations require protected owner governance." };
  }
  if (typeof source.relationship !== "string" || !invitationRelationships.includes(source.relationship as InvitationRelationship)) {
    return { ok: false as const, error: "Choose a working relationship separately from the application role." };
  }
  const role = source.role as InvitationRole;
  const relationship = source.relationship as InvitationRelationship;
  if ((role === "client") !== (relationship === "client")) {
    return { ok: false as const, error: "Client role must pair with the client relationship; staff/admin accounts must specify employee or contractor separately." };
  }
  if (typeof source.reason !== "string" || source.reason.trim().length < 20 || source.reason.length > 1000) {
    return { ok: false as const, error: "Explain the invitation need in 20–1000 characters." };
  }
  return { ok: true as const, draft: { email, role, relationship, reason: source.reason.trim() } };
}
