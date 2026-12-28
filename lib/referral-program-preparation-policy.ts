const fields = ["qualifyingEvent", "attribution", "rewardAndCurrency", "payout", "exclusions", "terms"] as const;
type Field = typeof fields[number];

export type ReferralProgramDraft = Record<Field, string>;

export const referralProgramFields: Array<{ key: Field; label: string; help: string }> = [
  { key: "qualifyingEvent", label: "Qualification event and eligibility", help: "Define which referred customer or project events qualify and who may participate." },
  { key: "attribution", label: "Attribution method and window", help: "Define how referrals are attributed and the time window for matching." },
  { key: "rewardAndCurrency", label: "Reward structure and currency", help: "Define fixed, percentage, tiered or non-cash reward terms, including currency where applicable." },
  { key: "payout", label: "Payout trigger and timing", help: "Define when a reward becomes payable, any threshold, and expected payout timing." },
  { key: "exclusions", label: "Exclusions and abuse controls", help: "Define ineligible cases, duplicate handling, reversals and review controls." },
  { key: "terms", label: "Participant terms and effective date", help: "Record the reviewed terms and when they should take effect." },
];

export function reviewReferralProgramDraft(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false as const, error: "Complete each program decision before reviewing." };
  const source = input as Record<string, unknown>;
  const draft = {} as ReferralProgramDraft;
  for (const key of fields) {
    const value = source[key];
    if (typeof value !== "string" || value.trim().length < 8 || value.length > 2000) return { ok: false as const, error: "Complete each program decision with at least eight characters; keep each answer under 2,000 characters." };
    draft[key] = value.trim();
  }
  return { ok: true as const, draft };
}
