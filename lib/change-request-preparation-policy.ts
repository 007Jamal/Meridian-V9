export type ChangeImpact = "no_expected_change" | "may_change" | "unknown";
export type ClientChangeRequestDraft = { title: string; description: string; reason: string; scopeImpact: ChangeImpact; costImpact: ChangeImpact; timelineImpact: ChangeImpact };

export function prepareClientChangeRequest(input: ClientChangeRequestDraft) {
  const title = input.title.trim();
  const description = input.description.trim();
  const reason = input.reason.trim();
  if (title.length < 3 || title.length > 200) return { ok: false as const, error: "Enter a title between 3 and 200 characters." };
  if (description.length < 10 || description.length > 8000) return { ok: false as const, error: "Describe the requested change in 10–8,000 characters." };
  if (reason.length > 2000) return { ok: false as const, error: "Keep the reason within 2,000 characters." };
  const impacts = [input.scopeImpact, input.costImpact, input.timelineImpact];
  if (impacts.some(value => !["no_expected_change", "may_change", "unknown"].includes(value))) return { ok: false as const, error: "Choose an impact response for scope, cost and timing." };
  return { ok: true as const, draft: { title, description, reason, scopeImpact: input.scopeImpact, costImpact: input.costImpact, timelineImpact: input.timelineImpact } };
}
