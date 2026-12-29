import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdminAccess } from "@/lib/admin-core";
import AdminMeetingCreate from "@/components/admin/AdminMeetingCreate";
import { operationsPage } from "@/lib/admin-operations-policy";

const pageSize = 25;

function label(value: string) { return value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()); }
function formatDate(value: string, timezone: string) {
  try { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: timezone }).format(new Date(value)); }
  catch { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
}

export default async function AdminMeetingsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = operationsPage((await searchParams).page);
  const [viewAccess, manageAccess] = await Promise.all([requireAdminAccess("bookings.view"), requireAdminAccess("bookings.manage")]);
  const { supabase, user } = viewAccess;
  if (!user) redirect("/login?next=/admin/meetings");
  const canManage = manageAccess.allowed;
  if (!(viewAccess.allowed || canManage)) redirect("/portal");

  const [meetingResult, projectsResult] = await Promise.all([
    supabase.from("project_meetings").select("id,title,meeting_type,status,starts_at,timezone,provider,project_id,client_id,meeting_url").order("starts_at", { ascending: false }).order("id", { ascending: false }).range((page - 1) * pageSize, (page - 1) * pageSize + pageSize),
    canManage ? supabase.from("projects").select("id,title,status").order("created_at", { ascending: false }).limit(100) : Promise.resolve({ data: [], error: null }),
  ]);
  const meetings = meetingResult.data?.slice(0, pageSize) ?? [];
  const meetingsUnavailable = Boolean(meetingResult.error);
  const hasMore = !meetingsUnavailable && (meetingResult.data?.length ?? 0) > pageSize;
  const projectsUnavailable = canManage && Boolean(projectsResult.error);
  const projects = projectsResult.data ?? [];

  return <main className="min-h-screen bg-pale px-5 py-10 text-navy sm:px-8"><div className="mx-auto max-w-6xl">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Operations</p><h1 className="mt-1 font-serif text-4xl">Client meetings</h1><p className="mt-2 text-sm text-gray">Schedule calls, keep meeting links attached to projects, and manage minutes before anything reaches the client.</p></div><Link href="/admin" className="text-xs font-semibold text-accent hover:underline">Admin home</Link></div>
    {canManage && (projectsUnavailable ? <p role="alert" className="mt-8 rounded-xl border border-amber-300 bg-amber-50 p-5 text-sm text-gray">Project choices for meeting preparation are unavailable because the project list could not be verified. Existing meeting records remain available separately.</p> : <AdminMeetingCreate projects={projects ?? []} />)}
    <section aria-label="Meeting register" className="mt-8 overflow-hidden rounded-2xl border border-line bg-white"><div className="border-b border-line p-5"><h2 className="font-serif text-2xl">Meeting register</h2><p className="mt-1 text-xs text-gray">Internal meeting records. Client-visible minutes are controlled separately.</p></div><div className="divide-y divide-line">{meetingsUnavailable ? <p role="alert" className="p-6 text-sm leading-6 text-red-900">Meeting records could not be verified. This is not an empty register.</p> : meetings.length ? meetings.map((meeting) => <Link key={meeting.id} href={`/admin/meetings/${meeting.id}`} className="block p-5 hover:bg-pale"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold">{meeting.title}</p><span className="rounded-full bg-pale px-2.5 py-1 text-[10px] font-semibold text-accent">{label(meeting.meeting_type)}</span><span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold capitalize text-gray">{label(meeting.status)}</span></div><p className="mt-2 text-xs text-gray">{formatDate(meeting.starts_at, meeting.timezone)} · {meeting.timezone} · {label(meeting.provider)}</p></div><span className="text-xs font-semibold text-accent">Manage</span></div></Link>) : <div className="p-8 text-sm text-gray">No meetings were returned for this page.</div>}</div></section>
    {!meetingsUnavailable && <nav aria-label="Admin meeting pages" className="mt-5 flex items-center justify-between gap-3 text-sm">{page > 1 ? <Link href={`/admin/meetings?page=${page - 1}`} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page} · Up to {pageSize} meetings</span>{hasMore && page < 10000 ? <Link href={`/admin/meetings?page=${page + 1}`} className="font-semibold text-accent">Next</Link> : <span/>}</nav>}
  </div></main>;
}
