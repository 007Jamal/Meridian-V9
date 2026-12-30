export type TeamProfileDraftInput = { name: string; title: string; order: string };
export type TeamProfileDraft = { name: string; title: string; order: number };

export function prepareTeamProfileDraft(input: TeamProfileDraftInput): { ok: true; draft: TeamProfileDraft } | { ok: false; error: string } {
  const name = input.name.trim();
  const title = input.title.trim();
  const orderText = input.order.trim();
  const order = Number(orderText);
  if (name.length < 2 || name.length > 100) return { ok: false, error: "Use 2–100 characters for the public name." };
  if (title.length < 2 || title.length > 120) return { ok: false, error: "Use 2–120 characters for the public title." };
  if (!/^(0|[1-9]\d{0,3})$/.test(orderText) || !Number.isInteger(order) || order > 9999) return { ok: false, error: "Display order must be a whole number from 0 to 9,999." };
  return { ok: true, draft: { name, title, order } };
}
