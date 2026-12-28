const fields = [
  "eligibility",
  "qualifyingEvent",
  "attribution",
  "selfReferralAndDuplicates",
  "rewardAndCurrency",
  "refundsAndReversals",
  "payout",
  "disputesAndAbuse",
  "termsAndApproval",
] as const;
type Field = typeof fields[number];

export type ReferralProgramDraft = Record<Field, string>;

export const referralProgramFields: Array<{ key: Field; label: string; help: string }> = [
  { key: "eligibility", label: "Participant and customer eligibility", help: "Define who may refer, which referred customers or organizations qualify, and any geographic or service limits." },
  { key: "qualifyingEvent", label: "Qualifying conversion event", help: "Define the exact event that qualifies, including the required settled payment or project state. A redirect or pending payment is not proof." },
  { key: "attribution", label: "Attribution method and window", help: "Define how referrals are attributed and the time window for matching." },
  { key: "selfReferralAndDuplicates", label: "Self-referrals and duplicate conversions", help: "Define self-referral restrictions, duplicate identity or project handling, and which referral receives attribution." },
  { key: "rewardAndCurrency", label: "Reward calculation and currency", help: "Define fixed, percentage, tiered or non-cash rewards, exact calculation basis, currency and rounding rules." },
  { key: "refundsAndReversals", label: "Refunds, chargebacks and reversals", help: "Define partial and full refund treatment, chargebacks, failed settlement and commission reversal timing." },
  { key: "payout", label: "Payout threshold, trigger and timing", help: "Define when rewards become payable, thresholds, payout schedule, methods, fees and any tax treatment." },
  { key: "disputesAndAbuse", label: "Disputes, abuse review and appeals", help: "Define fraud review, evidence, dispute windows, decision authority, appeal handling and audit requirements." },
  { key: "termsAndApproval", label: "Version, approval and effective date", help: "Record the proposed version and effective date, and identify the required business and legal approvers. This page does not approve or activate terms." },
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
