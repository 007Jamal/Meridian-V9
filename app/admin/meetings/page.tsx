import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import AdminMeetingCreate from "@/components/admin/AdminMeetingCreate";

function label(value: string) { return value.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()); }
function formatDate(value: string, timezone: string) {
  try { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short", timeZone: timezone }).format(new Date(value)); }
  catch { return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }
}

export default async function AdminMeetingsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/admin/meetings");
  const { data: canView } = await supabase.rpc("has_permission", { p_permission: "bookings.view" });
  const { data: canManage } = await supabase.rpc("has_permission", { p_permission: "bookings.manage" });
  const { data: founder } = await supabase.rpc("is_founder");
  if (!(canView || canManage || founder)) redirect("/portal");

  const [{ data: meetings }, { data: projects }] = await Promise.all([
    supabase.from("project_meetings").select("id,title,meeting_type,status,starts_at,timezone,provider,project_id,client_id,meeting_url").order("starts_at", { ascending: false }).limit(100),
    supabase.from("projects").select("id,title,status").order("created_at", { ascending: false }).limit(100),
  ]);

  return <main className="min-h-screen bg-pale px-5 py-10 text-navy sm:px-8"><div className="mx-auto max-w-6xl">
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Operations</p><h1 className="mt-1 font-serif text-4xl">Client meetings</h1><p className="mt-2 text-sm text-gray">Schedule calls, keep meeting links attached to projects, and manage minutes before anything reaches the client.</p></div><Link href="/admin" className="text-xs font-semibold text-accent hover:underline">Admin home</Link></div>
    {canManage || founder ? <AdminMeetingCreate projects={projects ?? []} /> : null}
    <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-white"><div className="border-b border-line p-5"><h2 className="font-serif text-2xl">Meeting register</h2><p className="mt-1 text-xs text-gray">Internal meeting records. Client-visible minutes are controlled separately.</p></div><div className="divide-y divide-line">{meetings?.length ? meetings.map((meeting) => <Link key={meeting.id} href={`/admin/meetings/${meeting.id}`} className="block p-5 hover:bg-pale"><div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between"><div><div className="flex flex-wrap items-center gap-2"><p className="text-sm font-semibold">{meeting.title}</p><span className="rounded-full bg-pale px-2.5 py-1 text-[10px] font-semibold text-accent">{label(meeting.meeting_type)}</span><span className="rounded-full border border-line px-2.5 py-1 text-[10px] font-semibold capitalize text-gray">{label(meeting.status)}</span></div><p className="mt-2 text-xs text-gray">{formatDate(meeting.starts_at, meeting.timezone)} · {meeting.timezone} · {label(meeting.provider)}</p></div><span className="text-xs font-semibold text-accent">Manage</span></div></Link>) : <div className="p-8 text-sm text-gray">No meetings scheduled yet.</div>}</div></section>
  </div></main>;
}
