"use client";

import { useState, type FormEvent } from "react";
import { prepareAdminMeetingDraft, type AdminMeetingDraft } from "@/lib/admin-meeting-preparation-policy";

type Project = { id: string; title: string; status: string };
const types = ["discovery", "project_kickoff", "review", "planning", "support", "consultation", "handover", "other"] as const;
const providers = ["google_meet", "zoom", "teams", "other"] as const;
const fieldClass = "min-h-11 rounded-xl border border-line bg-white px-4 text-sm outline-none focus:border-accent";

export default function AdminMeetingCreate({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<AdminMeetingDraft | null>(null);
  const [error, setError] = useState("");

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const result = prepareAdminMeetingDraft({
      title: form.get("title"),
      projectId: form.get("project_id"),
      meetingType: form.get("meeting_type"),
      provider: form.get("provider"),
      startsAtLocal: form.get("starts_at"),
      endsAtLocal: form.get("ends_at"),
      timezone: form.get("timezone"),
      meetingUrl: form.get("meeting_url"),
      agenda: form.get("agenda"),
    }, projects.map(project => project.id));
    if (!result.ok) { setError(result.error); setDraft(null); return; }
    setError("");
    setDraft(result.draft);
  }

  const selectedProject = draft?.projectId ? projects.find(project => project.id === draft.projectId) : null;
  return <section className="mt-8 rounded-2xl border border-line bg-white p-5 sm:p-7">
    <button type="button" onClick={() => { setOpen(value => !value); setDraft(null); setError(""); }} className="text-sm font-semibold text-navy">{open ? "Close meeting preparation" : "Prepare client meeting"}</button>
    {open ? draft ? <div className="mt-6 space-y-5">
      <p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local preparation only. This has not created a meeting, reserved availability, confirmed client or organization membership, or sent an invitation.</p>
      <dl className="grid gap-4 rounded-xl border border-line p-4 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-gray">Meeting title</dt><dd className="mt-1 break-words font-semibold text-navy">{draft.title}</dd></div>
        <div><dt className="text-xs text-gray">Project choice</dt><dd className="mt-1 break-words font-semibold text-navy">{selectedProject ? selectedProject.title : "No project selected"}</dd></div>
        <div><dt className="text-xs text-gray">Meeting type</dt><dd className="mt-1 font-semibold text-navy">{draft.meetingType.replaceAll("_", " ")}</dd></div>
        <div><dt className="text-xs text-gray">Provider choice</dt><dd className="mt-1 font-semibold text-navy">{draft.provider.replaceAll("_", " ")}</dd></div>
        <div><dt className="text-xs text-gray">Proposed start · local time</dt><dd className="mt-1 font-semibold text-navy">{draft.startsAtLocal} · {draft.timezone}</dd></div>
        <div><dt className="text-xs text-gray">Proposed end · local time</dt><dd className="mt-1 font-semibold text-navy">{draft.endsAtLocal ? `${draft.endsAtLocal} · ${draft.timezone}` : "Not set"}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-gray">Proposed meeting link</dt><dd className="mt-1 break-all font-semibold text-navy">{draft.meetingUrl ?? "Not set"}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-gray">Proposed client agenda</dt><dd className="mt-1 whitespace-pre-wrap break-words text-navy">{draft.agenda ?? "Not entered"}</dd></div>
      </dl>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="min-h-10 rounded-xl border border-line px-4 text-xs font-semibold text-navy">Edit preparation</button><button type="button" disabled className="min-h-10 rounded-xl bg-navy px-4 text-xs font-semibold text-white opacity-50">Create meeting unavailable</button></div>
    </div> : <form onSubmit={review} className="mt-6 grid gap-4 md:grid-cols-2">
      <p className="text-sm leading-6 text-gray md:col-span-2">Prepare a meeting outline for review. Availability, the client/organization mapping, invitations and the meeting record are not checked or changed here.</p>
      <label className="grid gap-2 text-xs font-semibold text-navy">Meeting title<input name="title" required maxLength={160} placeholder="Meeting title" className={fieldClass}/></label>
      <label className="grid gap-2 text-xs font-semibold text-navy">Project (optional)<select name="project_id" className={fieldClass}><option value="">No project linked</option>{projects.map(project => <option key={project.id} value={project.id}>{project.title} · {project.status}</option>)}</select></label>
      <label className="grid gap-2 text-xs font-semibold text-navy">Meeting type<select name="meeting_type" defaultValue="discovery" className={fieldClass}>{types.map(value => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
      <label className="grid gap-2 text-xs font-semibold text-navy">Provider<select name="provider" defaultValue="google_meet" className={fieldClass}>{providers.map(value => <option key={value} value={value}>{value.replaceAll("_", " ")}</option>)}</select></label>
      <label className="grid gap-2 text-xs font-semibold text-navy">Proposed start · local time<input name="starts_at" type="datetime-local" required className={fieldClass}/></label>
      <label className="grid gap-2 text-xs font-semibold text-navy">Proposed end · local time<input name="ends_at" type="datetime-local" className={fieldClass}/></label>
      <label className="grid gap-2 text-xs font-semibold text-navy">IANA time zone<input name="timezone" defaultValue="Africa/Lagos" maxLength={80} required className={fieldClass}/></label>
      <label className="grid gap-2 text-xs font-semibold text-navy">Meeting link · optional<input name="meeting_url" type="url" maxLength={2048} placeholder="https://…" className={fieldClass}/></label>
      <label className="grid gap-2 text-xs font-semibold text-navy md:col-span-2">Proposed client agenda<textarea name="agenda" maxLength={5000} rows={4} placeholder="Client-facing agenda" className="rounded-xl border border-line px-4 py-3 text-sm outline-none focus:border-accent"/></label>
      {error && <p role="alert" className="text-sm text-red-800 md:col-span-2">{error}</p>}
      <button type="submit" className="min-h-11 rounded-xl bg-navy px-5 text-xs font-semibold text-white md:col-span-2">Review meeting preparation</button>
    </form> : null}
  </section>;
}
