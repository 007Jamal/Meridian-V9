"use client";

import { useState, type FormEvent } from "react";

type MilestoneOption = { id: string; title: string };
type Draft = { milestoneId: string; title: string; clientTitle: string; description: string; dueDate: string; visibility: "internal" | "client" };
const empty: Draft = { milestoneId: "", title: "", clientTitle: "", description: "", dueDate: "", visibility: "internal" };
const field = "mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20";

export default function ProjectTaskPreparation({ milestones }: { milestones: MilestoneOption[] }) {
  const [draft, setDraft] = useState<Draft>(empty);
  const [review, setReview] = useState(false);
  const [error, setError] = useState("");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!milestones.some(milestone => milestone.id === draft.milestoneId)) {
      setError("Choose a milestone from this project.");
      setReview(false);
      return;
    }
    if (draft.visibility === "client" && !draft.clientTitle.trim()) {
      setError("Add a client-facing title before preparing a visible task.");
      setReview(false);
      return;
    }
    setError("");
    setReview(true);
  }

  return <section className="mt-6 rounded-2xl border border-line bg-white p-5 sm:p-6" aria-labelledby="project-task-preparation-heading">
    <h3 id="project-task-preparation-heading" className="font-serif text-xl text-navy">Prepare a delivery task</h3>
    <p className="mt-2 text-sm leading-6 text-gray">Prepare a milestone-linked task for review. The draft stays in this page and will not be assigned, saved, scheduled or shown to a client.</p>
    {!milestones.length ? <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Task preparation is unavailable until a project milestone is loaded.</p> : review ? <>
      <p role="status" className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Preparation only: no task was saved, assigned or shared.</p>
      <dl className="mt-4 grid gap-4 rounded-xl border border-line p-4 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-gray">Milestone</dt><dd className="mt-1 font-semibold">{milestones.find(milestone => milestone.id === draft.milestoneId)?.title}</dd></div>
        <div><dt className="text-xs text-gray">Visibility</dt><dd className="mt-1 font-semibold">{draft.visibility === "client" ? "Client visible after authorized save" : "Internal"}</dd></div>
        <div><dt className="text-xs text-gray">Internal task title</dt><dd className="mt-1 font-semibold">{draft.title.trim()}</dd></div>
        {draft.visibility === "client" && <div><dt className="text-xs text-gray">Client-facing title</dt><dd className="mt-1 font-semibold">{draft.clientTitle.trim()}</dd></div>}
        {draft.description.trim() && <div className="sm:col-span-2"><dt className="text-xs text-gray">Description</dt><dd className="mt-1 whitespace-pre-wrap">{draft.description.trim()}</dd></div>}
        <div><dt className="text-xs text-gray">Due date</dt><dd className="mt-1">{draft.dueDate || "Not set"}</dd></div>
      </dl>
      <div className="mt-4 flex flex-wrap gap-3"><button type="button" onClick={() => setReview(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit task preparation</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save task unavailable</button></div>
    </> : <form onSubmit={submit} className="mt-4 space-y-4">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label htmlFor="project-task-milestone" className="text-sm font-semibold">Milestone</label><select id="project-task-milestone" required value={draft.milestoneId} onChange={event => setDraft({ ...draft, milestoneId: event.target.value })} className={field}><option value="">Choose a milestone</option>{milestones.map(milestone => <option key={milestone.id} value={milestone.id}>{milestone.title}</option>)}</select></div>
        <div><label htmlFor="project-task-visibility" className="text-sm font-semibold">Visibility</label><select id="project-task-visibility" value={draft.visibility} onChange={event => setDraft({ ...draft, visibility: event.target.value as Draft["visibility"] })} className={field}><option value="internal">Internal</option><option value="client">Client visible after authorized save</option></select></div>
        <div><label htmlFor="project-task-title" className="text-sm font-semibold">Internal task title</label><input id="project-task-title" required minLength={3} maxLength={160} value={draft.title} onChange={event => setDraft({ ...draft, title: event.target.value })} className={field}/></div>
        {draft.visibility === "client" && <div><label htmlFor="project-task-client-title" className="text-sm font-semibold">Client-facing title</label><input id="project-task-client-title" required minLength={3} maxLength={160} value={draft.clientTitle} onChange={event => setDraft({ ...draft, clientTitle: event.target.value })} className={field}/></div>}
        <div className="sm:col-span-2"><label htmlFor="project-task-description" className="text-sm font-semibold">Description</label><textarea id="project-task-description" maxLength={2000} rows={3} value={draft.description} onChange={event => setDraft({ ...draft, description: event.target.value })} className={field}/></div>
        <div><label htmlFor="project-task-due-date" className="text-sm font-semibold">Due date</label><input id="project-task-due-date" type="date" value={draft.dueDate} onChange={event => setDraft({ ...draft, dueDate: event.target.value })} className={field}/></div>
      </div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review task preparation</button>
    </form>}
  </section>;
}
