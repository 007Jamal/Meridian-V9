import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireAdminAccess } from "@/lib/admin-core";
import AdminMeetingMinutes from "@/components/admin/AdminMeetingMinutes";
import { meetingMinutesProjection } from "@/lib/meeting-minutes-projection";
import { meetingTimeLabel, safeMeetingUrl } from "@/lib/portal-overview-policy";

function label(value: string) { return value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()); }

export default async function AdminMeetingDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase, user, allowed } = await requireAdminAccess("bookings.manage");
  if (!user) redirect(`/login?next=/admin/meetings/${id}`);
  if (!allowed) redirect("/admin/meetings");
  const meetingResult = await supabase.from("project_meetings").select("id,title,meeting_type,status,starts_at,ends_at,timezone,provider,meeting_url,agenda,internal_notes,client_notes,project_id,client_id").eq("id", id).maybeSingle();
  if (meetingResult.error) return <main className="min-h-screen bg-pale px-5 py-10 text-navy sm:px-8"><div className="mx-auto max-w-5xl"><Link href="/admin/meetings" className="text-xs font-semibold text-accent hover:underline">Back to meetings</Link><section className="mt-5 rounded-2xl border border-red-200 bg-white p-6"><h1 className="font-serif text-3xl">Meeting unavailable</h1><p role="alert" className="mt-3 text-sm leading-6 text-red-900">We could not verify this meeting record. It may be temporarily unavailable; this is not confirmation that the meeting does not exist.</p></section></div></main>;
  const meeting = meetingResult.data;
  if (!meeting) notFound();
  const [minutesResult, projectResult] = await Promise.all([
    supabase.from("meeting_minutes").select(meetingMinutesProjection).eq("meeting_id", id).maybeSingle(),
    meeting.project_id ? supabase.from("projects").select("id,title").eq("id", meeting.project_id).maybeSingle() : Promise.resolve({ data: null, error: null }),
  ]);
  const minutes = minutesResult.data;
  const project = projectResult.data;
  const meetingUrl = safeMeetingUrl(meeting.meeting_url);
  return <main className="min-h-screen bg-pale px-5 py-10 text-navy sm:px-8"><div className="mx-auto max-w-5xl">
    <Link href="/admin/meetings" className="text-xs font-semibold text-accent hover:underline">Back to meetings</Link>
    <section className="mt-5 rounded-2xl border border-line bg-white p-6 sm:p-8"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Client meeting</p><h1 className="mt-1 font-serif text-4xl">{meeting.title}</h1><p className="mt-2 text-sm text-gray">{meetingTimeLabel(meeting.starts_at, meeting.timezone, "full")} · {meeting.timezone}</p><p className="mt-1 text-xs text-gray">{label(meeting.meeting_type)} · {label(meeting.status)} · {label(meeting.provider)}{project ? ` · ${project.title}` : ""}</p></div>{meetingUrl ? <a href={meetingUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-10 items-center justify-center rounded-xl bg-navy px-4 text-xs font-semibold text-white">Open meeting link</a> : meeting.meeting_url ? <p role="status" className="text-xs text-gray">Meeting link is unavailable because its URL could not be verified as HTTPS.</p> : null}</div>
      {projectResult.error && <p role="alert" className="mt-3 text-sm text-red-900">Project context unavailable; the meeting record remains separate.</p>}
      {meeting.agenda ? <div className="mt-7 rounded-xl bg-[#fafbfd] p-4"><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">Agenda</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray">{meeting.agenda}</p></div> : null}
      <div className="mt-7 grid gap-4 md:grid-cols-2"><div><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">Internal notes</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray">{meeting.internal_notes || "No internal notes."}</p></div><div><p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-accent">Client notes</p><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-gray">{meeting.client_notes || "No client notes."}</p></div></div>
    </section>
    <AdminMeetingMinutes initial={minutes} unavailable={Boolean(minutesResult.error)} />
  </div></main>;
}
