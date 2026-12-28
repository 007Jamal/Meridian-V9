export const organizationAccessRequestKinds = ["invite_member", "remove_member", "correct_organization"] as const;
export type OrganizationAccessRequestKind = typeof organizationAccessRequestKinds[number];

export type OrganizationAccessRequestDraft = {
  kind: OrganizationAccessRequestKind;
  targetEmail: string | null;
  reason: string;
};

export type OrganizationAccessRequestResult =
  | { ok: true; draft: OrganizationAccessRequestDraft }
  | { ok: false; error: string };

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function prepareOrganizationAccessRequest(input: {
  kind: unknown;
  targetEmail: unknown;
  reason: unknown;
}): OrganizationAccessRequestResult {
  if (typeof input.kind !== "string" || !organizationAccessRequestKinds.includes(input.kind as OrganizationAccessRequestKind)) {
    return { ok: false, error: "Choose an organization request type." };
  }
  if (typeof input.targetEmail !== "string") return { ok: false, error: "Enter an email address for this request." };
  const targetEmail = input.targetEmail.trim().toLowerCase();
  const needsEmail = input.kind === "invite_member" || input.kind === "remove_member";
  if (needsEmail && (targetEmail.length > 254 || !emailPattern.test(targetEmail))) {
    return { ok: false, error: "Enter a valid account email for the requested membership review." };
  }
  if (!needsEmail && targetEmail) return { ok: false, error: "Remove the email address from an organization detail request." };
  if (typeof input.reason !== "string") return { ok: false, error: "Explain why this organization request needs review." };
  const reason = input.reason.trim();
  if (reason.length < 20 || reason.length > 1000) return { ok: false, error: "Use 20–1,000 characters to explain the requested review." };
  return {
    ok: true,
    draft: {
      kind: input.kind as OrganizationAccessRequestKind,
      targetEmail: needsEmail ? targetEmail : null,
      reason,
    },
  };
}
