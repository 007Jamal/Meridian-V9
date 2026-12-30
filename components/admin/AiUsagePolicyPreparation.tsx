"use client";

import { useState, type FormEvent } from "react";
import { aiUsagePolicyPreparationMarkdown, prepareAiUsagePolicy, type AiUsagePolicyDraft } from "@/lib/ai/provider-core";

const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";
const empty = { currency: "", userDailyTokenLimit: "", conversationTokenLimit: "", warningBalanceMinor: "", criticalBalanceMinor: "", balanceMaxAgeMinutes: "" };

export default function AiUsagePolicyPreparation() {
  const [draft, setDraft] = useState(empty);
  const [policy, setPolicy] = useState<AiUsagePolicyDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareAiUsagePolicy(draft);
    if (!result.ok) { setError(result.error); setPolicy(null); return; }
    setError("");
    setPolicy(result.policy);
  }

  function downloadReviewCopy() {
    if (!policy) return;
    const url = URL.createObjectURL(new Blob([aiUsagePolicyPreparationMarkdown(policy)], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `meridian-ai-usage-policy-${policy.currency.toLowerCase()}.md`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="ai-policy-preparation-heading">
    <h2 id="ai-policy-preparation-heading" className="font-serif text-2xl text-navy">Prepare usage limits</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Enter proposed limits for review. These values remain in this page only; no policy is stored, no balance is queried, and AI stays disabled. Currency and balance units must match the provider’s verified balance response.</p>
    {policy ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Preparation only: no settings changed and no AI request can use this draft.</p>
      <dl className="mt-5 grid gap-4 rounded-xl border border-line p-5 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-gray">Currency</dt><dd className="mt-1 font-semibold">{policy.currency}</dd></div>
        <div><dt className="text-xs text-gray">Daily tokens per user</dt><dd className="mt-1 font-semibold">{policy.userDailyTokenLimit.toLocaleString()}</dd></div>
        <div><dt className="text-xs text-gray">Tokens per conversation</dt><dd className="mt-1 font-semibold">{policy.conversationTokenLimit.toLocaleString()}</dd></div>
        <div><dt className="text-xs text-gray">Warning balance threshold</dt><dd className="mt-1 font-semibold">{policy.warningBalanceMinor.toLocaleString()} {policy.currency} minor units</dd></div>
        <div><dt className="text-xs text-gray">Critical balance cutoff</dt><dd className="mt-1 font-semibold">{policy.criticalBalanceMinor.toLocaleString()} {policy.currency} minor units</dd></div>
        <div><dt className="text-xs text-gray">Maximum evidence age</dt><dd className="mt-1 font-semibold">{policy.balanceMaxAgeMs / 60_000} minutes</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setPolicy(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit proposed limits</button><button type="button" onClick={downloadReviewCopy} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Download unapproved policy review</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save unavailable</button></div>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="ai-policy-currency" className="text-sm font-semibold">Provider balance currency</label><input id="ai-policy-currency" required maxLength={3} autoComplete="off" value={draft.currency} onChange={event => setDraft({ ...draft, currency: event.target.value })} className={field} aria-describedby="ai-policy-units"/><p id="ai-policy-units" className="mt-2 text-xs leading-5 text-gray">Three-letter currency code. Confirm the provider’s denomination before use.</p></div>
        <div><label htmlFor="ai-policy-daily" className="text-sm font-semibold">Daily token limit per user</label><input id="ai-policy-daily" required type="number" min={1} step={1} value={draft.userDailyTokenLimit} onChange={event => setDraft({ ...draft, userDailyTokenLimit: event.target.value })} className={field}/></div>
        <div><label htmlFor="ai-policy-conversation" className="text-sm font-semibold">Token limit per conversation</label><input id="ai-policy-conversation" required type="number" min={1} step={1} value={draft.conversationTokenLimit} onChange={event => setDraft({ ...draft, conversationTokenLimit: event.target.value })} className={field}/></div>
        <div><label htmlFor="ai-policy-age" className="text-sm font-semibold">Maximum balance evidence age (minutes)</label><input id="ai-policy-age" required type="number" min={1} step={1} value={draft.balanceMaxAgeMinutes} onChange={event => setDraft({ ...draft, balanceMaxAgeMinutes: event.target.value })} className={field}/></div>
        <div><label htmlFor="ai-policy-warning" className="text-sm font-semibold">Warning balance threshold (minor units)</label><input id="ai-policy-warning" required type="number" min={0} step={1} value={draft.warningBalanceMinor} onChange={event => setDraft({ ...draft, warningBalanceMinor: event.target.value })} className={field}/></div>
        <div><label htmlFor="ai-policy-critical" className="text-sm font-semibold">Critical balance cutoff (minor units)</label><input id="ai-policy-critical" required type="number" min={0} step={1} value={draft.criticalBalanceMinor} onChange={event => setDraft({ ...draft, criticalBalanceMinor: event.target.value })} className={field}/></div>
      </div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review proposed limits</button>
    </form>}
  </section>;
}
