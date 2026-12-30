"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { consultationDateInTimezone, prepareConsultation } from "@/lib/portal-account-policy";
import { preparePublicConsultation } from "@/lib/public-consultation-preparation-policy";
const field = "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy";
type CallDraft = { name?: string; email?: string; purpose: string; date: string; time: string; timezone: string; message: string };
export default function ConsultationPreparation({ publicMode = false }: { publicMode?: boolean }) {
  const [name, setName] = useState(""), [email, setEmail] = useState("");
  const [purpose, setPurpose] = useState("consultation"), [date, setDate] = useState(""), [time, setTime] = useState("");
  const [timezone, setTimezone] = useState(""), [message, setMessage] = useState(""), [error, setError] = useState("");
  const [draft, setDraft] = useState<CallDraft | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const minimumDate = consultationDateInTimezone(new Date(), timezone);
  useEffect(() => {
    try {
      const detected = Intl.DateTimeFormat().resolvedOptions().timeZone;
      if (detected) setTimezone(current => current || detected);
    } catch { /* The client can enter an IANA time zone manually. */ }
  }, []);
  function preview(event: React.FormEvent) {
    event.preventDefault();
    const schedule = prepareConsultation({ purpose, date, time, timezone, message });
    if (!schedule.ok) { setError(schedule.error); return; }
    if (publicMode) {
      const contact = preparePublicConsultation({ name, email });
      if (!contact.ok) { setError(contact.error); return; }
      setDraft({ ...contact.draft, ...schedule.draft });
    } else setDraft(schedule.draft);
    setError(""); requestAnimationFrame(() => heading.current?.focus());
  }
  return <section className="max-w-2xl rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 ref={heading} tabIndex={-1} className="font-serif text-2xl text-navy">{draft ? "Review your call request" : "Tell us about your call"}</h2>
    {draft ? <div className="mt-5 space-y-6">
      <p role="status" className="rounded-xl bg-pale p-4 text-sm leading-6 text-navy">Your request has not been sent and no time has been reserved. Meridian has not confirmed availability or a price.</p>
      <dl className="space-y-4 text-sm">{publicMode&&<><div><dt className="text-gray">Name</dt><dd className="mt-1 font-semibold text-navy">{draft.name}</dd></div><div><dt className="text-gray">Email</dt><dd className="mt-1 font-semibold text-navy">{draft.email}</dd></div></>}<div><dt className="text-gray">Purpose</dt><dd className="mt-1 font-semibold text-navy">{draft.purpose === "project_review" ? "Project review" : draft.purpose === "consultation" ? "Consultation" : "Other"}</dd></div><div><dt className="text-gray">Preferred time</dt><dd className="mt-1 break-words font-semibold text-navy">{draft.date} · {draft.time} · {draft.timezone}</dd></div><div><dt className="text-gray">What you would like to discuss</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-6 text-navy">{draft.message}</dd></div></dl>
      <p className="text-sm leading-6 text-gray">Sending will be available when booking requests are connected. You can prepare a support request if you need to discuss an existing booking.</p>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setDraft(null)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-navy">Edit request</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Send call request</button></div>
    </div> : <form onSubmit={preview} className="mt-5 space-y-5">
      <p className="text-sm leading-6 text-gray">Choose a preferred day and time of day. This preparation does not check availability or create a booking.</p>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {publicMode&&<div className="grid gap-5 sm:grid-cols-2"><label className="block text-sm font-semibold text-navy">Your name<input required autoComplete="name" value={name} onChange={event => setName(event.target.value)} maxLength={120} className={field}/></label><label className="block text-sm font-semibold text-navy">Email<input required type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} maxLength={254} className={field}/></label></div>}
      <div><label htmlFor="call-purpose" className="text-sm font-semibold text-navy">Purpose</label><select id="call-purpose" value={purpose} onChange={event => setPurpose(event.target.value)} className={field}><option value="consultation">Consultation</option><option value="project_review">Project review</option><option value="other">Other</option></select></div>
      <div className="grid gap-5 sm:grid-cols-2"><label className="block text-sm font-semibold text-navy">Preferred date<input type="date" required min={minimumDate ?? undefined} value={date} onChange={event => setDate(event.target.value)} className={`${field} min-w-0`}/></label><div><label htmlFor="call-time" className="text-sm font-semibold text-navy">Preferred time</label><select id="call-time" required value={time} onChange={event => setTime(event.target.value)} className={field}><option value="">Choose a time of day</option><option value="morning">Morning</option><option value="afternoon">Afternoon</option><option value="evening">Evening</option></select></div></div>
      <label className="block text-sm font-semibold text-navy">Time zone<input required value={timezone} onChange={event => setTimezone(event.target.value)} placeholder="Africa/Lagos" maxLength={100} aria-describedby="timezone-help" className={field}/></label><p id="timezone-help" className="text-xs leading-6 text-gray">We suggest your device time zone when available. Check it before reviewing; you can enter an IANA zone such as Africa/Lagos, Europe/London or America/New_York.</p>
      <label className="block text-sm font-semibold text-navy">What would you like to discuss?<textarea required value={message} onChange={event => setMessage(event.target.value)} maxLength={3000} rows={5} className={field}/></label>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review call request</button>
    </form>}
    <nav aria-label="Call request navigation" className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-accent">{publicMode?<><Link href="/contact">Contact Meridian</Link><Link href="/services">Browse services</Link></>:<><Link href="/portal/bookings">Back to bookings</Link><Link href="/portal/support/new">Prepare a support request</Link></>}</nav>
  </section>;
}
