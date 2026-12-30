"use client";

import { useState, type FormEvent } from "react";

type Kind = "employees" | "contractors";
type Stage = "start" | "active" | "exit";

const stages: Record<Kind, Record<Stage, { label: string; checkpoints: string[] }>> = {
  employees: {
    start: { label: "Onboarding preparation", checkpoints: ["Employment terms and start date reviewed", "Role, department and reporting contact confirmed", "Identity and account setup requested through the authorized workflow", "Required policies and training identified", "Initial access and project scope reviewed"] },
    active: { label: "Employment review preparation", checkpoints: ["Current role and department reviewed", "Training and policy acknowledgements checked", "Leave and availability reviewed with project coverage", "Performance review owner and date confirmed", "Current access and assignments reviewed"] },
    exit: { label: "Offboarding preparation", checkpoints: ["End date and contractual obligations confirmed", "Project handoff and open work owner identified", "Client communication and knowledge transfer planned", "Account access revocation requested through the authorized workflow", "Company resources and records return process reviewed"] },
  },
  contractors: {
    start: { label: "Engagement preparation", checkpoints: ["Signed engagement terms and approved scope confirmed", "Start and end dates reviewed", "Named project assignment and supervisor confirmed", "Only required project and resource access requested", "Client confidentiality and communication boundaries reviewed"] },
    active: { label: "Engagement review preparation", checkpoints: ["Work remains within the recorded engagement scope", "Project assignment and backup coverage reviewed", "Availability and milestone commitments checked", "Current access matches active assignments", "Payment and deliverable records routed to authorized workflows"] },
    exit: { label: "Engagement close preparation", checkpoints: ["End date, deliverables and outstanding obligations confirmed", "Project handoff and client update planned", "Private files and credentials return or removal reviewed", "Access revocation requested through the authorized workflow", "Final payment and closeout routed to the finance workflow"] },
  },
};

export default function EmploymentLifecyclePreparation({ kind, currentStatus }: { kind: Kind; currentStatus: string }) {
  const [stage, setStage] = useState<Stage | "">(() => currentStatus.trim().toLowerCase() === "active" ? "active" : "");
  const [checked, setChecked] = useState<string[]>([]);
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState("");
  const selected = stage ? stages[kind][stage] : null;

  function toggle(value: string) {
    setChecked(current => current.includes(value) ? current.filter(item => item !== value) : [...current, value]);
  }

  function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!stage) {
      setError("Choose the lifecycle stage you want to prepare.");
      return;
    }
    if (!checked.length) {
      setError("Select at least one checkpoint to review.");
      return;
    }
    setError("");
    setReviewing(true);
  }

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="employment-preparation-heading">
    <h2 id="employment-preparation-heading" className="font-serif text-2xl">Lifecycle preparation</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Use this local checklist to prepare a review of the employment or engagement record. It does not certify completion, change account access, assign project work or save HR evidence.</p>
    {reviewing ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Preparation only: no checklist evidence was saved, and no employment status or access changed.</p>
      <dl className="mt-5 space-y-4 text-sm"><div><dt className="font-semibold">Record type</dt><dd className="mt-1 text-gray">{kind === "employees" ? "Employee" : "Contractor engagement"}</dd></div><div><dt className="font-semibold">Recorded status</dt><dd className="mt-1 text-gray">{currentStatus}</dd></div><div><dt className="font-semibold">Review stage</dt><dd className="mt-1 text-gray">{selected?.label || "Not selected"}</dd></div><div><dt className="font-semibold">Checkpoints selected for discussion</dt><dd className="mt-2"><ul className="list-disc space-y-2 pl-5 leading-6">{checked.map(item => <li key={item}>{item}</li>)}</ul></dd></div></dl>
      <div className="mt-6 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Record review unavailable</button></div>
    </> : <form onSubmit={prepare} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div><label htmlFor="lifecycle-stage" className="text-sm font-semibold">Review stage</label><select id="lifecycle-stage" value={stage} onChange={event => { setStage(event.target.value as Stage | ""); setChecked([]); }} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/20"><option value="">Choose a review stage</option>{Object.entries(stages[kind]).map(([key, value]) => <option key={key} value={key}>{value.label}</option>)}</select></div>
      {selected ? <fieldset><legend className="text-sm font-semibold">Checkpoints to review</legend><div className="mt-3 space-y-2">{selected.checkpoints.map(item => <label key={item} className="flex cursor-pointer items-start gap-3 rounded-xl border border-line p-3 text-sm leading-6"><input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} className="mt-1 size-4 accent-navy"/><span>{item}</span></label>)}</div></fieldset> : <p role="status" className="rounded-xl border border-line bg-pale p-4 text-sm leading-6 text-gray">The recorded status does not select a review stage. Choose the appropriate lifecycle context before continuing.</p>}
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review checklist</button>
    </form>}
  </section>;
}
