"use client";

import { useState, type FormEvent } from "react";

const checkpoints = [
  "Identify the approved backup source and its recovery window",
  "Confirm encryption and least-privilege access for the restore target",
  "Restore into an isolated non-production environment",
  "Verify authentication, authorization boundaries and data consistency",
  "Measure recovery time and data point against approved objectives",
  "Record approval, evidence, cleanup and follow-up ownership in the runbook",
];
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function RecoveryPreparation() {
  const [service, setService] = useState("");
  const [scope, setScope] = useState("");
  const [planned, setPlanned] = useState<string[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (planned.length === 0) {
      setError("Select at least one recovery checkpoint to plan.");
      setReviewing(false);
      return;
    }
    setError("");
    setReviewing(true);
  }

  function toggle(checkpoint: string) {
    setPlanned(current => current.includes(checkpoint) ? current.filter(item => item !== checkpoint) : [...current, checkpoint]);
  }

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="recovery-preparation-heading">
    <h2 id="recovery-preparation-heading" className="font-serif text-2xl text-navy">Prepare a restore drill</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Plan only. Do not enter credentials, backup locations, customer identifiers, or evidence payloads. Selecting a checkpoint does not verify a backup or authorize a restore.</p>
    {reviewing ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Planning only: backup coverage remains unknown, no restore was run, and no recovery time or data objective was verified.</p>
      <dl className="mt-5 grid gap-4 rounded-xl border border-line p-5 text-sm">
        <div><dt className="text-xs text-gray">Service or system in scope</dt><dd className="mt-1 font-semibold">{service.trim()}</dd></div>
        <div><dt className="text-xs text-gray">Proposed non-sensitive scope</dt><dd className="mt-1 whitespace-pre-wrap">{scope.trim() || "Not entered"}</dd></div>
        <div><dt className="text-xs text-gray">Checkpoints planned, not completed</dt><dd className="mt-2"><ul className="list-disc space-y-1 pl-5">{planned.map(item => <li key={item}>{item}</li>)}</ul></dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit drill plan</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Record restore drill unavailable</button></div>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="recovery-service" className="text-sm font-semibold">Service or system in scope</label><input id="recovery-service" required minLength={2} maxLength={120} value={service} onChange={event => setService(event.target.value)} className={field}/></div>
        <div><label htmlFor="recovery-scope" className="text-sm font-semibold">Proposed non-sensitive scope</label><input id="recovery-scope" maxLength={240} value={scope} onChange={event => setScope(event.target.value)} className={field}/></div>
      </div>
      <fieldset><legend className="text-sm font-semibold">Checkpoints to plan</legend><div className="mt-3 grid gap-2 sm:grid-cols-2">{checkpoints.map(item => <label key={item} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm leading-6"><input type="checkbox" checked={planned.includes(item)} onChange={() => toggle(item)} className="mt-1 size-4 accent-navy"/><span>{item}</span></label>)}</div></fieldset>
      <p className="text-xs leading-5 text-gray">Recovery time and recovery point objectives are not set here. Confirm them with the approved owner before a drill. Never use this preparation page to start a production restore.</p>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review restore plan</button>
    </form>}
  </section>;
}
