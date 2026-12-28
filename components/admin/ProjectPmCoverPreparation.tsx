"use client";

import { useState, type FormEvent } from "react";
import { prepareProjectPmCover, type ProjectPmCoverDraft } from "@/lib/project-pm-cover-preparation-policy";

type Candidate = { id: string; label: string };
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function ProjectPmCoverPreparation({ candidates, initialPrimaryPmId, initialBackupPmId }: { candidates: Candidate[]; initialPrimaryPmId: string; initialBackupPmId: string }) {
  const [primaryPmId, setPrimaryPmId] = useState(initialPrimaryPmId);
  const [backupPmId, setBackupPmId] = useState(initialBackupPmId);
  const [rationale, setRationale] = useState("");
  const [draft, setDraft] = useState<ProjectPmCoverDraft | null>(null);
  const [error, setError] = useState("");
  const candidateIds = candidates.map(candidate => candidate.id);
  const label = (id: string | null) => id ? candidates.find(candidate => candidate.id === id)?.label ?? "Current PM reference unavailable" : "No backup PM recorded";

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareProjectPmCover({ candidateIds, primaryPmId, backupPmId, rationale });
    if (!result.ok) { setError(result.error); setDraft(null); return; }
    setError("");
    setDraft(result.draft);
  }

  return <section aria-labelledby="pm-cover-preparation-heading" className="mt-6 rounded-2xl border border-line bg-white p-5 sm:p-6">
    <h3 id="pm-cover-preparation-heading" className="font-serif text-xl text-navy">Prepare a PM cover plan</h3>
    <p className="mt-2 text-sm leading-6 text-gray">This local review can compare only the current primary and backup PM references. It cannot add a person or change project assignments.</p>
    {!candidates.length ? <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">No current PM reference is available to prepare a cover plan.</p> : draft ? <>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Preparation only: no PM assignment changed. Employment or contractor engagement, department, project scope and current/future availability still require verification.</p>
      <dl className="mt-4 grid gap-4 rounded-xl border border-line p-4 text-sm sm:grid-cols-2"><div><dt className="text-xs text-gray">Proposed primary PM</dt><dd className="mt-1 font-semibold">{label(draft.primaryPmId)}</dd></div><div><dt className="text-xs text-gray">Proposed backup PM</dt><dd className="mt-1 font-semibold">{label(draft.backupPmId)}</dd></div><div className="sm:col-span-2"><dt className="text-xs text-gray">Coverage rationale</dt><dd className="mt-1 whitespace-pre-wrap">{draft.rationale}</dd></div></dl>
      <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit PM cover preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save PM assignments unavailable</button></div>
    </> : <form onSubmit={review} className="mt-4 space-y-4">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2"><label className="block text-sm font-semibold">Proposed primary PM<select required value={primaryPmId} onChange={event => setPrimaryPmId(event.target.value)} className={field}><option value="">Choose a current PM reference</option>{candidates.map(candidate => <option key={candidate.id} value={candidate.id}>{candidate.label}</option>)}</select></label><label className="block text-sm font-semibold">Proposed backup PM<select value={backupPmId} onChange={event => setBackupPmId(event.target.value)} className={field}><option value="">No backup reference</option>{candidates.map(candidate => <option key={candidate.id} value={candidate.id}>{candidate.label}</option>)}</select></label></div>
      <label className="block text-sm font-semibold">Coverage rationale<textarea required value={rationale} onChange={event => setRationale(event.target.value)} minLength={10} maxLength={600} rows={3} className={field}/></label>
      <p className="text-xs leading-5 text-gray">Only existing primary/backup references are offered. A name or current project reference does not verify active engagement, permission scope or availability.</p>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review PM cover plan</button>
    </form>}
  </section>;
}
