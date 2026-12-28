"use client";

import { useState } from "react";
import { prepareClientChangeRequest, type ChangeImpact, type ClientChangeRequestDraft } from "@/lib/change-request-preparation-policy";

const impactOptions: Array<{ value: ChangeImpact; label: string }> = [
  { value: "no_expected_change", label: "No change expected" },
  { value: "may_change", label: "May change" },
  { value: "unknown", label: "Not sure — please assess" },
];

function ImpactField({ label, value, onChange }: { label: string; value: ChangeImpact; onChange: (value: ChangeImpact) => void }) {
  return <label className="block text-sm font-medium text-navy">{label}<select aria-label={label} value={value} onChange={event => onChange(event.target.value as ChangeImpact)} className="mt-2 min-h-11 w-full rounded-xl border border-line bg-white px-3 text-sm"><option value="unknown">Not sure — please assess</option><option value="no_expected_change">No change expected</option><option value="may_change">May change</option></select></label>;
}

export default function ChangeRequestPreparation({ projectTitle }: { projectTitle: string }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [reason, setReason] = useState("");
  const [scopeImpact, setScopeImpact] = useState<ChangeImpact>("unknown");
  const [costImpact, setCostImpact] = useState<ChangeImpact>("unknown");
  const [timelineImpact, setTimelineImpact] = useState<ChangeImpact>("unknown");
  const [error, setError] = useState("");
  const [review, setReview] = useState<ClientChangeRequestDraft | null>(null);

  if (review) return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl text-navy">Review your request</h2><p className="mt-2 text-sm text-gray">Project: {projectTitle}</p><dl className="mt-6 space-y-5"><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Requested change</dt><dd className="mt-1 font-semibold text-navy">{review.title}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Details</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-navy">{review.description}</dd></div><div><dt className="text-xs font-semibold uppercase tracking-wide text-gray">Reason</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6 text-navy">{review.reason || "No reason added."}</dd></div>{([["Scope impact", review.scopeImpact], ["Cost impact", review.costImpact], ["Timing impact", review.timelineImpact]] as const).map(([label, value]) => <div key={label}><dt className="text-xs font-semibold uppercase tracking-wide text-gray">{label}</dt><dd className="mt-1 text-sm text-navy">{value === "no_expected_change" ? "No change expected" : value === "may_change" ? "May change" : "Not sure — please assess"}</dd></div>)}</dl><p role="status" className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-gray">This request has not been submitted or saved. Meridian has not reviewed or approved a change, price or revised schedule.</p><div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setReview(null)} className="min-h-11 rounded-xl border border-line px-4 text-sm font-semibold">Edit request</button><button type="button" disabled className="min-h-11 rounded-xl bg-navy px-5 text-sm font-semibold text-white opacity-50">Submit change request unavailable</button></div></section>;

  return <form className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-7" onSubmit={event => { event.preventDefault(); const result = prepareClientChangeRequest({ title, description, reason, scopeImpact, costImpact, timelineImpact }); if (!result.ok) { setError(result.error); return; } setError(""); setReview(result.draft); }}><div><h2 className="font-serif text-2xl text-navy">Prepare a change request</h2><p className="mt-2 text-sm leading-6 text-gray">Describe the change you want to discuss. Meridian must assess and confirm any scope, cost or schedule impact before work changes.</p></div><label className="block text-sm font-medium text-navy">Request title<input value={title} onChange={event => setTitle(event.target.value)} maxLength={200} required minLength={3} className="mt-2 min-h-11 w-full rounded-xl border border-line px-3 text-sm"/></label><label className="block text-sm font-medium text-navy">What would you like changed?<textarea value={description} onChange={event => setDescription(event.target.value)} rows={5} maxLength={8000} required minLength={10} className="mt-2 w-full rounded-xl border border-line px-3 py-3 text-sm leading-6"/></label><label className="block text-sm font-medium text-navy">Why is this change needed?<textarea value={reason} onChange={event => setReason(event.target.value)} rows={3} maxLength={2000} className="mt-2 w-full rounded-xl border border-line px-3 py-3 text-sm leading-6"/></label><fieldset className="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-3"><legend className="px-1 text-sm font-semibold text-navy">Your current impact assessment</legend><ImpactField label="Scope" value={scopeImpact} onChange={setScopeImpact}/><ImpactField label="Cost" value={costImpact} onChange={setCostImpact}/><ImpactField label="Timing" value={timelineImpact} onChange={setTimelineImpact}/></fieldset>{error && <p role="alert" className="text-sm text-red-800">{error}</p>}<button type="submit" className="min-h-11 rounded-xl bg-navy px-5 text-sm font-semibold text-white hover:bg-accent">Review request</button><p className="text-xs leading-5 text-gray">Review is local to this page. No project record or client approval is changed.</p></form>;
}
