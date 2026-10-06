import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminMeetingMinutes from "@/components/admin/AdminMeetingMinutes";

function label(value: string) { return value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()); }
function formatDate(value: string, timezone: string) { try { return new Intl.DateTimeFormat("en", { dateStyle: "full", timeStyle: "short", timeZone: timezone }).format(new Date(value)); } catch { return new Date(value).toLocaleString(); } }

export default async function AdminMeetingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser(); if (!user) redirect(`/login?next=/admin/meetings/${id}`);
  const { data: canManage } = await supabase.rpc("has_permission", { p_permission: "bookings.manage" }); const { data: founder } = await supabase.rpc("is_founder");
  if (!(canManage || founder)) redirect("/admin/meetings");
  const { data: meeting } = await supabase.from("project_meetings").select("id,title,meeting_type,status,starts_at,ends_at,timezone,provider,meeting_url,agenda,internal_notes,client_notes,project_id,client_id").eq("id", id).maybeSingle();
  if (!meeting) { notFound(); return null; }
  const { data: minutes } = await supabase.from("meeting_minutes").select("*").eq("meeting_id", id).maybeSingle();
  const { data: project } = meeting.project_id ? await supabase.from("projects").select("id,title").eq("id", meeting.project_id).maybeSingle() : { data: null };
  return <main className="min-h-screen bg-pale px-5 py-10 text-navy sm:px-8"><div className="mx-auto max-w-5xl">
    <Link href="/admin/meetings" className="text-xs font-semibold text-accent hover:underline">Back to meetings</Link>
    <section className="mt-5 rounded-2xl border border-line bg-white p-6 sm:p-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Client meeting</p><h1 className="mt-1 font-serif text-4xl">{meeting.title}</h1><p className="mt-2 text-sm text-gray">{formatDate(meeting.starts_at, meeting.timezone)} · {meeting.timezone}</p><p className="mt-1 text-xs text-gray">{label(meeting.meeting_type)} · {label(meeting.status)} · {label(meeting.provider)}{project ? ` · ${project.title}` : ""}</p></div>{meeting.meeting_url ? <a href={meeting.meeting_url} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-navy px-4 text-xs font-semibold text-white">Open meeting link</a> : null}</div>
      {meeting.agenda ? <div className="mt-7 rounded-xl bg-[#fafbfd] p-4"><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">Agenda</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray">{meeting.agenda}</p></div> : null}
      <div className="mt-7 grid gap-4 md:grid-cols-2"><div><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">Internal notes</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray">{meeting.internal_notes || "No internal notes."}</p></div><div><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">Client notes</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray">{meeting.client_notes || "No client notes."}</p></div></div>
    </section>
    <AdminMeetingMinutes meetingId={meeting.id} initial={minutes} />
  </div></main>;
}
