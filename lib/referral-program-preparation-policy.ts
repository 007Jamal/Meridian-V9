const fields = [
  "eligibility",
  "qualifyingEvent",
  "attribution",
  "selfReferralAndDuplicates",
  "rewardAndCurrency",
  "refundsAndReversals",
  "payout",
  "disputesAndAbuse",
] as const;
type Field = typeof fields[number];

export type ReferralProgramDraft = Record<Field, string> & { versionLabel: string; approvalRoute: string; effectiveDate: string };

export const referralProgramFields: Array<{ key: Field; label: string; help: string }> = [
  { key: "eligibility", label: "Participant and customer eligibility", help: "Define who may refer, which referred customers or organizations qualify, and any geographic or service limits." },
  { key: "qualifyingEvent", label: "Qualifying conversion event", help: "Define the exact event that qualifies, including the required settled payment or project state. A redirect or pending payment is not proof." },
  { key: "attribution", label: "Attribution method and window", help: "Define how referrals are attributed and the time window for matching." },
  { key: "selfReferralAndDuplicates", label: "Self-referrals and duplicate conversions", help: "Define self-referral restrictions, duplicate identity or project handling, and which referral receives attribution." },
  { key: "rewardAndCurrency", label: "Reward calculation and currency", help: "Define fixed, percentage, tiered or non-cash rewards, exact calculation basis, currency and rounding rules." },
  { key: "refundsAndReversals", label: "Refunds, chargebacks and reversals", help: "Define partial and full refund treatment, chargebacks, failed settlement and commission reversal timing." },
  { key: "payout", label: "Payout threshold, trigger and timing", help: "Define when rewards become payable, thresholds, payout schedule, methods, fees and any tax treatment." },
  { key: "disputesAndAbuse", label: "Disputes, abuse review and appeals", help: "Define fraud review, evidence, dispute windows, decision authority, appeal handling and audit requirements." },
];

export function referralProgramDraftMarkdown(draft: ReferralProgramDraft) {
  const sections = referralProgramFields.map(field => `## ${field.label}\n\n${draft[field.key]}`);
  return [
    "# Referral program terms proposal",
    "",
    "**Status: Unapproved local preparation.** This copy is not saved, approved, published, active or evidence of a payout. A separate authorized reviewer must approve any future terms.",
    "",
    `**Proposed version:** ${draft.versionLabel}`,
    `**Proposed effective date:** ${draft.effectiveDate}`,
    `**Proposed approval route:** ${draft.approvalRoute}`,
    "",
    ...sections.flatMap(section => [section, ""]),
  ].join("\n");
}

export function reviewReferralProgramDraft(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return { ok: false as const, error: "Complete each program decision before reviewing." };
  const source = input as Record<string, unknown>;
  const draft = {} as ReferralProgramDraft;
  for (const key of fields) {
    const value = source[key];
    if (typeof value !== "string" || value.trim().length < 8 || value.length > 2000) return { ok: false as const, error: "Complete each program decision with at least eight characters; keep each answer under 2,000 characters." };
    draft[key] = value.trim();
  }
  const versionLabel = source.versionLabel;
  if (typeof versionLabel !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$/.test(versionLabel.trim())) return { ok: false as const, error: "Enter a version label of 1–40 letters, numbers, dots, underscores or hyphens." };
  const approvalRoute = source.approvalRoute;
  if (typeof approvalRoute !== "string" || approvalRoute.trim().length < 8 || approvalRoute.length > 500) return { ok: false as const, error: "Identify the required approval route in 8–500 characters. Approval still needs a separate, authorized reviewer." };
  const effectiveDate = source.effectiveDate;
  const parsedDate = typeof effectiveDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(effectiveDate) ? new Date(`${effectiveDate}T00:00:00.000Z`) : null;
  if (!parsedDate || !Number.isFinite(parsedDate.getTime()) || parsedDate.toISOString().slice(0, 10) !== effectiveDate) return { ok: false as const, error: "Choose a valid proposed effective date." };
  draft.versionLabel = versionLabel.trim();
  draft.approvalRoute = approvalRoute.trim();
  draft.effectiveDate = effectiveDate;
  return { ok: true as const, draft };
}
