"use client";
import { useState } from "react";

type Minutes = { id: string; meeting_id: string; summary: string | null; discussion_points: string | null; decisions: string | null; action_items: string | null; next_steps: string | null; client_visible: boolean; status: string } | null;
const fields = [
  ["summary", "Summary"],
  ["discussion_points", "Discussion points"],
  ["decisions", "Decisions"],
  ["action_items", "Action items"],
  ["next_steps", "Next steps"],
] as const;
const transitionLabels: Record<string, string[]> = {
  draft: ["Submit for review"],
  review: ["Return to draft", "Approve"],
  approved: ["Publish to client"],
  published: ["Archive"],
};
export default function AdminMeetingMinutes({ initial, unavailable = false }: { initial: Minutes; unavailable?: boolean }) {
  const [form,setForm]=useState({summary:initial?.summary??"",discussion_points:initial?.discussion_points??"",decisions:initial?.decisions??"",action_items:initial?.action_items??"",next_steps:initial?.next_steps??""});
  const [review,setReview]=useState<typeof form|null>(null);
  if (unavailable) return <section aria-label="Meeting minutes" className="mt-8 rounded-2xl border border-red-200 bg-white p-6 sm:p-8"><h2 className="font-serif text-3xl">Minutes unavailable</h2><p role="alert" className="mt-3 text-sm leading-6 text-red-900">The existing minutes could not be verified. Draft preparation and workflow actions are hidden until the current record can be checked.</p></section>;
  const currentStatus=initial?.status.replaceAll("_"," ")??"Draft preparation";
  return <section className="mt-8 rounded-2xl border border-line bg-white p-6 sm:p-8"><div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Minutes workflow preparation</p><h2 className="mt-1 font-serif text-3xl">{currentStatus}</h2><p className="mt-2 text-xs text-gray">Draft internally → review → approve → publish to the client.</p></div><span className="rounded-full bg-pale px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.1em] text-accent">{initial?.client_visible ? "Recorded client-visible" : "Internal"}</span></div>
    {review ? <div className="mt-6 space-y-5"><p role="status" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local preparation only. Nothing was saved, approved, published or shared with the client.</p><dl className="divide-y divide-line rounded-xl border border-line px-4">{fields.map(([key,label])=><div key={key} className="py-3"><dt className="text-xs font-semibold text-gray">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm text-navy">{review[key]||"Not entered"}</dd></div>)}</dl><div className="flex flex-wrap gap-3"><button type="button" onClick={()=>setReview(null)} className="min-h-10 rounded-xl border border-line px-4 text-xs font-semibold text-navy">Edit preparation</button><button type="button" disabled className="min-h-10 rounded-xl bg-navy px-4 text-xs font-semibold text-white opacity-50">Save draft unavailable</button></div></div> : <><div className="mt-7 grid gap-4">{fields.map(([key,label])=><textarea key={key} aria-label={label} value={form[key]} onChange={e=>setForm({...form,[key]:e.target.value})} placeholder={label} className="min-h-28 rounded-xl border border-line px-4 py-3 text-sm"/>)}</div><div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={()=>setReview({...form})} className="min-h-10 rounded-xl bg-navy px-4 text-xs font-semibold text-white">Review minutes preparation</button><button type="button" disabled className="min-h-10 rounded-xl border border-line px-4 text-xs font-semibold text-navy opacity-50">Save draft unavailable</button></div></>}
    <p className="mt-4 text-xs leading-5 text-gray">Recorded state: {currentStatus} · {initial?.client_visible ? "recorded as client-visible" : "not recorded as client-visible"}. Durable drafting, approval, publishing, audit and RLS checks are deferred.</p>
    {initial && transitionLabels[initial.status] && <div className="mt-5 flex flex-wrap gap-3">{transitionLabels[initial.status].map(label=><button key={label} type="button" disabled aria-label={`${label} unavailable`} className="min-h-10 rounded-xl border border-line px-4 text-xs font-semibold text-navy opacity-50">{label} unavailable</button>)}</div>}
  </section>;
}
