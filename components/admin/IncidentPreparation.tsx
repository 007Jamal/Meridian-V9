"use client";

import { useState, type FormEvent } from "react";

type Severity = "Minor" | "Major" | "Critical";
type Draft = { severity: Severity; summary: string; service: string; detectedAt: string; impact: string; containment: string; lead: string; communicationsOwner: string; nextUpdate: string; recoveryCheck: string };
const empty: Draft = { severity: "Minor", summary: "", service: "", detectedAt: "", impact: "", containment: "", lead: "", communicationsOwner: "", nextUpdate: "", recoveryCheck: "" };
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function IncidentPreparation() {
  const [draft, setDraft] = useState<Draft>(empty);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft.lead.trim().toLowerCase() === draft.communicationsOwner.trim().toLowerCase()) {
      setError("Prepare a separate incident lead and communications owner.");
      setReviewing(false);
      return;
    }
    setError("");
    setReviewing(true);
  }

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="incident-preparation-heading">
    <h2 id="incident-preparation-heading" className="font-serif text-2xl text-navy">Prepare an incident response</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Use this local draft to organize an initial response. Do not enter client or staff names, account identifiers, credentials, payment details, or raw evidence. Use role or team labels for proposed owners. This page cannot record an incident or notify responders.</p>
    {reviewing ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Preparation only: no incident was recorded and no responder was notified. For an active critical incident, use the approved emergency channel now.</p>
      <dl className="mt-5 grid gap-4 rounded-xl border border-line p-5 text-sm sm:grid-cols-2">
        {([["Severity", draft.severity], ["Affected service", draft.service], ["Summary", draft.summary], ["Detected", draft.detectedAt], ["Impact", draft.impact], ["Containment", draft.containment], ["Proposed incident lead role/team", draft.lead], ["Proposed communications owner role/team", draft.communicationsOwner], ["Next update", draft.nextUpdate], ["Recovery verification", draft.recoveryCheck]] as const).map(([label, value]) => <div key={label}><dt className="text-xs text-gray">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words font-medium">{value || "Not entered"}</dd></div>)}
      </dl>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit incident preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Record incident unavailable</button></div>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="incident-severity" className="text-sm font-semibold">Severity</label><select id="incident-severity" value={draft.severity} onChange={event => setDraft({ ...draft, severity: event.target.value as Severity })} className={field}><option>Minor</option><option>Major</option><option>Critical</option></select></div>
        <div><label htmlFor="incident-service" className="text-sm font-semibold">Affected service or system</label><input id="incident-service" required minLength={2} maxLength={120} value={draft.service} onChange={event => setDraft({ ...draft, service: event.target.value })} className={field}/></div>
        <div><label htmlFor="incident-summary" className="text-sm font-semibold">Short summary</label><input id="incident-summary" required minLength={5} maxLength={180} value={draft.summary} onChange={event => setDraft({ ...draft, summary: event.target.value })} className={field}/></div>
        <div><label htmlFor="incident-detected" className="text-sm font-semibold">Detection time</label><input id="incident-detected" required type="datetime-local" value={draft.detectedAt} onChange={event => setDraft({ ...draft, detectedAt: event.target.value })} className={field}/></div>
        <div><label htmlFor="incident-impact" className="text-sm font-semibold">Known impact</label><textarea id="incident-impact" required minLength={10} maxLength={1200} rows={4} value={draft.impact} onChange={event => setDraft({ ...draft, impact: event.target.value })} className={field}/></div>
        <div><label htmlFor="incident-containment" className="text-sm font-semibold">Containment or immediate action</label><textarea id="incident-containment" required minLength={10} maxLength={1200} rows={4} value={draft.containment} onChange={event => setDraft({ ...draft, containment: event.target.value })} className={field}/></div>
        <div><label htmlFor="incident-lead" className="text-sm font-semibold">Proposed incident lead role or team</label><input id="incident-lead" required minLength={2} maxLength={120} aria-describedby="incident-lead-help" placeholder="Example: on-call operations lead" value={draft.lead} onChange={event => setDraft({ ...draft, lead: event.target.value })} className={field}/><p id="incident-lead-help" className="mt-2 text-xs leading-5 text-gray">Use an operational role or team label. Do not enter a person's name or account ID.</p></div>
        <div><label htmlFor="incident-comms-owner" className="text-sm font-semibold">Proposed communications owner role or team</label><input id="incident-comms-owner" required minLength={2} maxLength={120} aria-describedby="incident-comms-owner-help" placeholder="Example: client communications team" value={draft.communicationsOwner} onChange={event => setDraft({ ...draft, communicationsOwner: event.target.value })} className={field}/><p id="incident-comms-owner-help" className="mt-2 text-xs leading-5 text-gray">Use a separate operational role or team label. Do not enter a person's name or account ID.</p></div>
        <div><label htmlFor="incident-next-update" className="text-sm font-semibold">Next update time</label><input id="incident-next-update" required type="datetime-local" value={draft.nextUpdate} onChange={event => setDraft({ ...draft, nextUpdate: event.target.value })} className={field}/></div>
        <div><label htmlFor="incident-recovery-check" className="text-sm font-semibold">Recovery verification criteria</label><textarea id="incident-recovery-check" required minLength={10} maxLength={1200} rows={4} value={draft.recoveryCheck} onChange={event => setDraft({ ...draft, recoveryCheck: event.target.value })} className={field}/></div>
      </div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review response preparation</button>
    </form>}
  </section>;
}
