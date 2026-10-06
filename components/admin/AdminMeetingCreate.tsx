"use client";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Project = { id: string; title: string; status: string };
const types = ["discovery","project_kickoff","review","planning","support","consultation","handover","other"];
const providers = ["google_meet","zoom","teams","other"];

export default function AdminMeetingCreate({ projects }: { projects: Project[] }) {
  const [open, setOpen] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  async function submit(formData: FormData) {
    setBusy(true); setError("");
    const supabase = createClient();
    const projectId = String(formData.get("project_id") || "") || null;
    const starts = String(formData.get("starts_at") || "");
    const ends = String(formData.get("ends_at") || "");
    const { data: { user } } = await supabase.auth.getUser();
    if (!user || !starts) { setError("A signed-in admin and start time are required."); setBusy(false); return; }
    let clientId: string | null = null;
    let organizationId: string | null = null;
    if (projectId) {
      const { data: project } = await supabase.from("projects").select("client_id,organization_id").eq("id", projectId).maybeSingle();
      clientId = project?.client_id ?? null; organizationId = project?.organization_id ?? null;
    }
    const { error: insertError } = await supabase.from("project_meetings").insert({
      project_id: projectId, client_id: clientId, organization_id: organizationId,
      title: String(formData.get("title") || "Client meeting"), meeting_type: String(formData.get("meeting_type") || "other"),
      status: "scheduled", starts_at: new Date(starts).toISOString(), ends_at: ends ? new Date(ends).toISOString() : null,
      timezone: String(formData.get("timezone") || "Africa/Lagos"), provider: String(formData.get("provider") || "google_meet"),
      meeting_url: String(formData.get("meeting_url") || "") || null, agenda: String(formData.get("agenda") || "") || null,
      created_by: user.id,
    });
    if (insertError) setError(insertError.message); else window.location.reload();
    setBusy(false);
  }
  return <section className="mt-8 rounded-2xl border border-line bg-white p-5 sm:p-7"><button type="button" onClick={() => setOpen(!open)} className="text-sm font-semibold text-navy">{open ? "Close scheduler" : "Schedule a client call"}</button>{open ? <form action={submit} className="mt-6 grid gap-4 md:grid-cols-2">
    <input name="title" required placeholder="Meeting title" className="min-h-11 rounded-xl border border-line px-4 text-sm outline-none focus:border-accent" />
    <select name="project_id" className="min-h-11 rounded-xl border border-line bg-white px-4 text-sm"><option value="">No project linked</option>{projects.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}</select>
    <select name="meeting_type" defaultValue="discovery" className="min-h-11 rounded-xl border border-line bg-white px-4 text-sm">{types.map(v => <option key={v} value={v}>{v.replaceAll("_", " ")}</option>)}</select>
    <select name="provider" defaultValue="google_meet" className="min-h-11 rounded-xl border border-line bg-white px-4 text-sm">{providers.map(v => <option key={v} value={v}>{v.replaceAll("_", " ")}</option>)}</select>
    <input name="starts_at" type="datetime-local" required className="min-h-11 rounded-xl border border-line px-4 text-sm" />
    <input name="ends_at" type="datetime-local" className="min-h-11 rounded-xl border border-line px-4 text-sm" />
    <input name="timezone" defaultValue="Africa/Lagos" className="min-h-11 rounded-xl border border-line px-4 text-sm" />
    <input name="meeting_url" type="url" placeholder="Google Meet / Zoom / Teams link" className="min-h-11 rounded-xl border border-line px-4 text-sm" />
    <textarea name="agenda" placeholder="Client-facing agenda" className="min-h-28 rounded-xl border border-line px-4 py-3 text-sm md:col-span-2" />
    {error ? <p className="text-xs text-red-700 md:col-span-2">{error}</p> : null}
    <button disabled={busy} className="min-h-11 rounded-xl bg-navy px-5 text-xs font-semibold text-white disabled:opacity-50 md:col-span-2">{busy ? "Scheduling…" : "Schedule meeting"}</button>
  </form> : null}</section>;
}
