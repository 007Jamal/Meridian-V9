"use client";

import { useState, type FormEvent } from "react";

type Scope = "global" | "project" | "department" | "organization";
type Draft = { permissionKey: string; scope: Scope; scopeId: string; startsAt: string; expiresAt: string; reason: string };
const emptyDraft: Draft = { permissionKey: "", scope: "global", scopeId: "", startsAt: "", expiresAt: "", reason: "" };
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const permissionKey = /^[a-z][a-z0-9._-]{0,99}$/;

export default function PermissionRequestPreparation({initialPermissionKey=""}:{initialPermissionKey?:string}) {
  const [draft, setDraft] = useState<Draft>(()=>({...emptyDraft,permissionKey:initialPermissionKey}));
  const [error, setError] = useState("");
  const [reviewing, setReviewing] = useState(false);

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!permissionKey.test(draft.permissionKey.trim())) {
      setError("Enter a permission key such as projects.edit or finance.manage.");
      return;
    }
    if (draft.scope !== "global" && !uuid.test(draft.scopeId.trim())) {
      setError("Enter the UUID for the selected project, department or organization scope.");
      return;
    }
    if (draft.startsAt && !Number.isFinite(Date.parse(draft.startsAt))) {
      setError("Enter a valid requested start time.");
      return;
    }
    if (draft.expiresAt && (!Number.isFinite(Date.parse(draft.expiresAt)) || (draft.startsAt && Date.parse(draft.expiresAt) <= Date.parse(draft.startsAt)))) {
      setError("Expiry must be later than the requested start time.");
      return;
    }
    if (draft.reason.trim().length < 20) {
      setError("Explain the work need in at least 20 characters.");
      return;
    }
    setError("");
    setReviewing(true);
  }

  function change<K extends keyof Draft>(key: K, value: Draft[K]) {
    setDraft(current => ({ ...current, [key]: value }));
  }

  return <section className="rounded-2xl border border-line bg-white p-5 sm:p-7" aria-labelledby="permission-request-heading">
    <h2 id="permission-request-heading" className="font-serif text-2xl text-navy">Prepare an access request</h2>
    <p className="mt-3 text-sm leading-7 text-gray">Describe the permission and scope you need for your work. This preparation stays in this page; no request is submitted, no approver is notified, and your access does not change.</p>
    {reviewing ? <>
      <p role="status" className="mt-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6">Local review only: this request was not saved or routed.</p>
      <dl className="mt-5 grid gap-4 rounded-xl border border-line p-5 text-sm sm:grid-cols-2">
        <div><dt className="text-xs text-gray">Permission key</dt><dd className="mt-1 break-all font-semibold">{draft.permissionKey.trim()}</dd></div>
        <div><dt className="text-xs text-gray">Requested scope</dt><dd className="mt-1 font-semibold">{draft.scope}{draft.scope !== "global" ? ` · ${draft.scopeId.trim()}` : ""}</dd></div>
        <div><dt className="text-xs text-gray">Requested start</dt><dd className="mt-1">{draft.startsAt || "Not specified"}</dd></div>
        <div><dt className="text-xs text-gray">Requested expiry</dt><dd className="mt-1">{draft.expiresAt || "Not specified"}</dd></div>
        <div className="sm:col-span-2"><dt className="text-xs text-gray">Reason</dt><dd className="mt-1 whitespace-pre-wrap break-words">{draft.reason.trim()}</dd></div>
      </dl>
      <div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setReviewing(false)} className="rounded-xl border border-line px-4 py-3 text-sm font-semibold">Edit request</button><button type="button" disabled className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white opacity-50">Submit unavailable</button></div>
    </> : <form onSubmit={review} className="mt-5 space-y-5">
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <div><label htmlFor="permission-request-key" className="text-sm font-semibold">Permission key</label><input id="permission-request-key" value={draft.permissionKey} onChange={event => change("permissionKey", event.target.value)} maxLength={100} autoComplete="off" placeholder="projects.edit" className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" aria-describedby="permission-request-key-help"/><p id="permission-request-key-help" className="mt-2 text-xs leading-5 text-gray">Use the registered key from the permission catalog. The catalog and current effective access are not verified in this form.</p></div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div><label htmlFor="permission-request-scope" className="text-sm font-semibold">Requested scope</label><select id="permission-request-scope" value={draft.scope} onChange={event => change("scope", event.target.value as Scope)} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy"><option value="global">Global</option><option value="project">Project</option><option value="department">Department</option><option value="organization">Organization</option></select></div>
        {draft.scope !== "global" && <div><label htmlFor="permission-request-scope-id" className="text-sm font-semibold">Scope record ID</label><input id="permission-request-scope-id" value={draft.scopeId} onChange={event => change("scopeId", event.target.value)} maxLength={36} autoComplete="off" placeholder="UUID" className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy"/></div>}
        <div><label htmlFor="permission-request-start" className="text-sm font-semibold">Requested start (optional)</label><input id="permission-request-start" type="datetime-local" value={draft.startsAt} onChange={event => change("startsAt", event.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy"/></div>
        <div><label htmlFor="permission-request-expiry" className="text-sm font-semibold">Requested expiry (optional)</label><input id="permission-request-expiry" type="datetime-local" value={draft.expiresAt} onChange={event => change("expiresAt", event.target.value)} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy"/></div>
      </div>
      <div><label htmlFor="permission-request-reason" className="text-sm font-semibold">Work need</label><textarea id="permission-request-reason" value={draft.reason} onChange={event => change("reason", event.target.value)} minLength={20} maxLength={1000} rows={5} className="mt-2 block w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-navy outline-none focus:border-accent focus:ring-2 focus:ring-accent/20" aria-describedby="permission-request-reason-help"/><p id="permission-request-reason-help" className="mt-2 text-xs leading-5 text-gray">20–1000 characters. Explain the task, why this scope is needed, and when it should end.</p></div>
      <button type="submit" className="rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">Review request</button>
    </form>}
    <p className="mt-5 text-xs leading-6 text-gray">A request is not an approval or grant. A different authorized approver must review any future submission; self-approved elevation is prohibited.</p>
  </section>;
}
