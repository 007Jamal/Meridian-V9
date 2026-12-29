"use client";

import { useState, type FormEvent } from "react";
import { prepareProjectTemplate, type ProjectTemplateDraft } from "@/lib/project-template-preparation-policy";

const initial = { title: "", service: "", outcome: "", milestones: "", tasks: "", teamRoles: "", acceptanceCriteria: "", handoffChecklist: "", clientVisibility: "", versionNote: "" };
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function ProjectTemplatePreparation() {
  const [values, setValues] = useState(initial);
  const [draft, setDraft] = useState<ProjectTemplateDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = prepareProjectTemplate(values);
    if (!result.ok) { setError(result.error); setDraft(null); return; }
    setError("");
    setDraft(result.draft);
  }

  const outlines: Array<[string, string[]]> = draft ? [["Milestone sequence", draft.milestones], ["Starter tasks", draft.tasks], ["Team-role coverage", draft.teamRoles], ["Client acceptance criteria", draft.acceptanceCriteria], ["Handoff checklist", draft.handoffChecklist]] : [];

  return <section aria-labelledby="project-template-heading" className="rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 id="project-template-heading" className="font-serif text-2xl text-navy">{draft ? "Review delivery template outline" : "Prepare a delivery template"}</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Define a reusable outline without assigning people or dates. This preparation stays in the browser and does not save a template or change a project.</p>
    {draft ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Preparation only: no template was saved, approved or copied into a project.</p>
      <dl className="mt-5 grid gap-5 rounded-xl border border-line p-5 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-gray">Template name</dt><dd className="mt-1 font-semibold">{draft.title}</dd></div>
        <div><dt className="text-xs text-gray">Service or delivery type</dt><dd className="mt-1 font-semibold">{draft.service}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-gray">Client outcome</dt><dd className="mt-1 whitespace-pre-wrap">{draft.outcome}</dd></div>
        {outlines.map(([label, items]) => <div key={label}><dt className="text-xs text-gray">{label}</dt><dd><ol className="mt-2 list-decimal space-y-1 pl-5">{items.map(item => <li key={item}>{item}</li>)}</ol></dd></div>)}
        <div className="sm:col-span-2"><dt className="text-xs text-gray">Client visibility guidance</dt><dd className="mt-1 whitespace-pre-wrap">{draft.clientVisibility}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-gray">Version rationale</dt><dd className="mt-1 whitespace-pre-wrap">{draft.versionNote}</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit template outline</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save template unavailable</button></div>
      <p className="mt-3 text-xs leading-5 text-gray">Template versioning, approval and copying are unavailable until their data and transaction contracts are verified.</p>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Template name<input required value={values.title} onChange={event => setValues(current => ({ ...current, title: event.target.value }))} maxLength={120} className={field}/></label>
        <label className="block text-sm font-semibold">Service or delivery type<input required value={values.service} onChange={event => setValues(current => ({ ...current, service: event.target.value }))} maxLength={120} className={field}/></label>
        <label className="block text-sm font-semibold sm:col-span-2">Client outcome<textarea required value={values.outcome} onChange={event => setValues(current => ({ ...current, outcome: event.target.value }))} minLength={10} maxLength={800} rows={3} className={field}/></label>
        <label className="block text-sm font-semibold">Milestone sequence <span className="font-normal text-gray">(one per line, up to 12)</span><textarea required value={values.milestones} onChange={event => setValues(current => ({ ...current, milestones: event.target.value }))} maxLength={1800} rows={5} className={field}/></label>
        <label className="block text-sm font-semibold">Starter tasks <span className="font-normal text-gray">(one per line, up to 30)</span><textarea required value={values.tasks} onChange={event => setValues(current => ({ ...current, tasks: event.target.value }))} maxLength={5000} rows={5} className={field}/></label>
        <label className="block text-sm font-semibold">Team-role coverage <span className="font-normal text-gray">(roles only, one per line)</span><textarea required value={values.teamRoles} onChange={event => setValues(current => ({ ...current, teamRoles: event.target.value }))} maxLength={1000} rows={4} className={field}/></label>
        <label className="block text-sm font-semibold">Client acceptance criteria <span className="font-normal text-gray">(one observable criterion per line)</span><textarea required value={values.acceptanceCriteria} onChange={event => setValues(current => ({ ...current, acceptanceCriteria: event.target.value }))} maxLength={2400} rows={4} className={field}/></label>
        <label className="block text-sm font-semibold">Handoff checklist <span className="font-normal text-gray">(one closeout item per line)</span><textarea required value={values.handoffChecklist} onChange={event => setValues(current => ({ ...current, handoffChecklist: event.target.value }))} maxLength={2400} rows={4} className={field}/></label>
        <label className="block text-sm font-semibold">Client visibility guidance<textarea required value={values.clientVisibility} onChange={event => setValues(current => ({ ...current, clientVisibility: event.target.value }))} minLength={10} maxLength={800} rows={4} className={field}/></label>
        <label className="block text-sm font-semibold sm:col-span-2">Version rationale<input required value={values.versionNote} onChange={event => setValues(current => ({ ...current, versionNote: event.target.value }))} minLength={5} maxLength={240} className={field}/></label>
      </div>
      <button type="submit" className="rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white">Review template outline</button>
    </form>}
  </section>;
}
