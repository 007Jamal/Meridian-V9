"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { preparePreferences, prepareProfile } from "@/lib/portal-account-policy";

const field = "mt-2 w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy";
export default function AccountSettingsPreparation({ kind, details, preferences }: { kind: "profile" | "preferences"; details?: { name: string; username: string }; preferences?: { inApp: boolean; email: boolean } | null }) {
  const [name, setName] = useState(details?.name ?? ""), [username, setUsername] = useState(details?.username ?? "");
  const [inApp, setInApp] = useState<boolean | null>(preferences?.inApp ?? null), [email, setEmail] = useState<boolean | null>(preferences?.email ?? null);
  const [review, setReview] = useState(false), [error, setError] = useState("");
  const heading = useRef<HTMLHeadingElement>(null);
  function preview(event: React.FormEvent) {
    event.preventDefault();
    const result = kind === "profile" ? prepareProfile({ name, username }) : preparePreferences({ inApp, email });
    if (!result.ok) { setError(result.error); return; }
    setError(""); setReview(true);
    requestAnimationFrame(() => heading.current?.focus());
  }
  return <section className="max-w-2xl rounded-2xl border border-line bg-white p-5 sm:p-7">
    <h2 ref={heading} tabIndex={-1} className="font-serif text-2xl text-navy">{review ? "Review your changes" : kind === "profile" ? "Your account details" : "Routine updates"}</h2>
    {review ? <div className="mt-5 space-y-6">
      <p role="status" className="rounded-xl bg-pale p-4 text-sm leading-6 text-navy">These changes have not been saved. Your current account details and notification delivery are unchanged.</p>
      <dl className="space-y-4 break-words text-sm">{kind === "profile" ? <><div><dt className="text-gray">Name</dt><dd className="mt-1 font-semibold text-navy">{name.trim()}</dd></div><div><dt className="text-gray">Username</dt><dd className="mt-1 font-semibold text-navy">{username.trim()}</dd></div></> : <><div><dt className="text-gray">In-app updates</dt><dd className="mt-1 font-semibold text-navy">{inApp ? "On" : "Off"}</dd></div><div><dt className="text-gray">Email updates</dt><dd className="mt-1 font-semibold text-navy">{email ? "On" : "Off"}</dd></div></>}</dl>
      <p className="text-sm leading-6 text-gray">Saving will be available when account updates are connected.{kind === "profile" ? " Username availability will be checked then." : " Essential service and security messages follow Meridian’s delivery rules."}</p>
      <div className="flex flex-wrap gap-3"><button type="button" onClick={() => setReview(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-navy">Edit changes</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Save changes</button></div>
    </div> : <form onSubmit={preview} className="mt-5 space-y-5">
      {error && <p id="account-preparation-error" role="alert" className="text-sm text-red-700">{error}</p>}
      <p className="text-sm leading-6 text-gray">Prepare your changes and review them before saving becomes available. Nothing is saved by this form.</p>
      {kind === "profile" ? <>
        <label className="block text-sm font-semibold text-navy">Full name<input value={name} onChange={event => setName(event.target.value)} autoComplete="name" maxLength={120} required className={field}/></label>
        <label className="block text-sm font-semibold text-navy">Username<input value={username} onChange={event => setUsername(event.target.value)} autoComplete="username" maxLength={40} required aria-describedby="username-help" className={field}/></label>
        <p id="username-help" className="text-xs leading-6 text-gray">Use 3–40 letters, numbers or underscores. Email and organization membership are managed separately.</p>
      </> : <>
        {!preferences && <p className="rounded-xl bg-pale p-4 text-sm leading-6 text-navy">No saved preferences were returned. Choose both options to prepare a preference; no default has been applied.</p>}
        <div><label htmlFor="in-app-preference" className="text-sm font-semibold text-navy">In-app updates</label><select id="in-app-preference" value={inApp == null ? "" : String(inApp)} onChange={event => setInApp(event.target.value === "" ? null : event.target.value === "true")} required className={field}><option value="">Choose a preference</option><option value="true">On</option><option value="false">Off</option></select></div>
        <div><label htmlFor="email-preference" className="text-sm font-semibold text-navy">Email updates</label><select id="email-preference" value={email == null ? "" : String(email)} onChange={event => setEmail(event.target.value === "" ? null : event.target.value === "true")} required className={field}><option value="">Choose a preference</option><option value="true">On</option><option value="false">Off</option></select></div>
        <p className="text-xs leading-6 text-gray">These preferences concern routine updates. SMS and WhatsApp options will appear when those channels are available. Essential service and security messages have separate delivery rules.</p>
      </>}
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review changes</button>
    </form>}
    <Link href="/portal/profile" className="mt-6 inline-flex text-sm font-semibold text-accent">Back to profile</Link>
  </section>;
}
