"use client";

import { useState, type FormEvent } from "react";

const types = ["Access request", "Correction request", "Deletion request", "Processing restriction", "Consent withdrawal", "Other privacy request"];
const scopes = ["Scope not established", "Account and profile data", "Organization membership", "Project delivery records", "Billing records", "Communications", "Consent and preferences"];
const checkpoints = [
  "Plan identity and authority verification",
  "Plan a data-source and request-scope review",
  "Plan legal-hold and third-party-rights review",
  "Plan completion evidence and retention outcome",
];
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function PrivacyRequestPreparation() {
  const [type, setType] = useState(types[0]);
  const [scope, setScope] = useState(scopes[0]);
  const [nextStep, setNextStep] = useState("");
  const [planned, setPlanned] = useState<string[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = nextStep.trim();
    if (!next && planned.length === 0) {
      setError("Add a next step or select at least one checkpoint to plan.");
      setReviewing(false);
      return;
    }
    setError("");
    setReviewing(true);
  }

  function toggle(checkpoint: string) {
    setPlanned(current => current.includes(checkpoint) ? current.filter(item => item !== checkpoint) : [...current, checkpoint]);
  }

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="privacy-request-preparation-heading">
    <h2 id="privacy-request-preparation-heading" className="font-serif text-2xl text-navy">Prepare intake and handling</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Do not enter names, email addresses, account IDs, request documents or other identifying details here. These selections are a local handling plan; they do not verify identity, accept a request or set a legal deadline.</p>
    {reviewing ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Planning only: no request was accepted, no identity or authority was verified, and no deadline, owner or retention decision was recorded.</p>
      <dl className="mt-5 grid gap-4 rounded-xl border border-line p-5 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-gray">Request type</dt><dd className="mt-1 font-semibold">{type}</dd></div>
        <div><dt className="text-xs text-gray">Provisional scope</dt><dd className="mt-1 font-semibold">{scope}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-gray">Next handling step</dt><dd className="mt-1 whitespace-pre-wrap">{nextStep.trim() || "Not entered"}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-gray">Checkpoints planned</dt><dd className="mt-2">{planned.length ? <ul className="list-disc space-y-1 pl-5">{planned.map(item => <li key={item}>{item}</li>)}</ul> : "None selected"}</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit handling plan</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Submit request unavailable</button></div>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="privacy-request-type" className="text-sm font-semibold">Request type</label><select id="privacy-request-type" value={type} onChange={event => setType(event.target.value)} className={field}>{types.map(value => <option key={value}>{value}</option>)}</select></div>
        <div><label htmlFor="privacy-request-scope" className="text-sm font-semibold">Provisional data area</label><select id="privacy-request-scope" value={scope} onChange={event => setScope(event.target.value)} className={field}>{scopes.map(value => <option key={value}>{value}</option>)}</select></div>
        <div className="sm:col-span-2"><label htmlFor="privacy-next-step" className="text-sm font-semibold">Next handling step (no identifying details)</label><textarea id="privacy-next-step" maxLength={500} rows={3} value={nextStep} onChange={event => setNextStep(event.target.value)} className={field}/></div>
      </div>
      <fieldset><legend className="text-sm font-semibold">Checkpoints to plan</legend><div className="mt-3 grid gap-2 sm:grid-cols-2">{checkpoints.map(item => <label key={item} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm leading-6"><input type="checkbox" checked={planned.includes(item)} onChange={() => toggle(item)} className="mt-1 size-4 accent-navy"/><span>{item}</span></label>)}</div></fieldset>
      <p className="text-xs leading-5 text-gray">Selecting a checkpoint means it is planned, not completed. Confirm legal deadlines and retention with the approved privacy procedure.</p>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review handling plan</button>
    </form>}
  </section>;
}
