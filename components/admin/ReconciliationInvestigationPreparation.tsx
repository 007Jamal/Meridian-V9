"use client";

import { useState, type FormEvent } from "react";
import { prepareReconciliationInvestigation, type InvestigationCategory, type ReconciliationInvestigationDraft } from "@/lib/reconciliation-investigation-preparation-policy";

type RecordOption = { id: string; paymentId: string | null; status: string };
const labels: Record<InvestigationCategory, string> = {
  provider_event: "Verify provider event and transaction identity",
  amount_currency: "Compare exact amount and currency",
  duplicate_delivery: "Investigate duplicate delivery or retry",
  invoice_balance: "Check invoice or milestone balance",
  refund_adjustment: "Check related refund or adjustment history",
};
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function ReconciliationInvestigationPreparation({ records }: { records: RecordOption[] }) {
  const [recordId, setRecordId] = useState(records[0]?.id ?? "");
  const [category, setCategory] = useState<InvestigationCategory>("provider_event");
  const [rationale, setRationale] = useState("");
  const [nextAction, setNextAction] = useState("");
  const [draft, setDraft] = useState<ReconciliationInvestigationDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareReconciliationInvestigation({ recordIds: records.map(record => record.id), recordId, category, rationale, nextAction });
    if (!result.ok) { setError(result.error); setDraft(null); return; }
    setError("");
    setDraft(result.draft);
  }

  const selected = records.find(record => record.id === (draft?.recordId ?? recordId));
  return <section aria-labelledby="reconciliation-preparation-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-6">
    <h2 id="reconciliation-preparation-heading" className="font-serif text-2xl text-navy">Prepare an investigation plan</h2>
    <p className="mt-2 text-sm leading-6 text-gray">Capture the evidence area and next investigation step for finance review. This stays in this page only; it does not resolve a record, confirm a charge, change any balance, contact a provider or customer, or create audit evidence.</p>
    {draft ? <>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local preparation only. No reconciliation or payment state changed.</p>
      <dl className="mt-4 grid gap-4 rounded-xl border border-line p-4 text-sm"><div><dt className="text-xs text-gray">Reconciliation record</dt><dd className="mt-1 font-semibold">{selected?.id} · {selected?.status} · Payment {selected?.paymentId ?? "not linked"}</dd></div><div><dt className="text-xs text-gray">Investigation area</dt><dd className="mt-1 font-semibold">{labels[draft.category]}</dd></div><div><dt className="text-xs text-gray">Internal rationale</dt><dd className="mt-1 whitespace-pre-wrap">{draft.rationale}</dd></div><div><dt className="text-xs text-gray">Next action</dt><dd className="mt-1 whitespace-pre-wrap">{draft.nextAction}</dd></div></dl>
      <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit investigation plan</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save investigation unavailable</button></div>
    </> : <form onSubmit={review} className="mt-4 space-y-4">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <label className="block text-sm font-semibold">Reconciliation record<select required value={recordId} onChange={event => setRecordId(event.target.value)} className={field}>{records.map(record => <option key={record.id} value={record.id}>{record.status} · {record.paymentId ?? "No payment linked"} · {record.id}</option>)}</select></label>
      <label className="block text-sm font-semibold">Investigation area<select required value={category} onChange={event => setCategory(event.target.value as InvestigationCategory)} className={field}>{Object.entries(labels).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
      <label className="block text-sm font-semibold">Internal rationale<textarea required minLength={20} maxLength={1000} rows={3} value={rationale} onChange={event => setRationale(event.target.value)} className={field}/></label>
      <label className="block text-sm font-semibold">Next action<textarea required minLength={5} maxLength={500} rows={2} value={nextAction} onChange={event => setNextAction(event.target.value)} className={field}/></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review investigation plan</button>
    </form>}
  </section>;
}
