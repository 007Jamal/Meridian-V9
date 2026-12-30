import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import AiUsagePolicyPreparation from "@/components/admin/AiUsagePolicyPreparation";
import { requireAdminAccess } from "@/lib/admin-core";
import { providerCredentialReady } from "@/lib/ai/provider-core";

const workstreams = [
  { title: "Provider and model", detail: "Use a provider adapter, with DeepSeek as the first planned provider. Keep credentials in server-only secret storage and keep provider-specific response details behind a normalized contract.", acceptance: "Provider health, model identity, timeout, retry and unavailable-provider behavior are verified without exposing credentials." },
  { title: "Audience and context", detail: "Keep public assistance separate from authenticated client assistance. Retrieve only approved, audience-matched knowledge and the current client's authorized project context.", acceptance: "Public prompts cannot reach client data; one client cannot retrieve another client's records; internal and HR content stays unavailable." },
  { title: "Usage and balance controls", detail: "Track input/output usage and estimated cost, reconcile provider balance in its actual currency, and define warning/critical thresholds plus a manual disable path.", acceptance: "Threshold alerts, unavailable balance behavior, manual disable and recovery are tested with provider fixtures and staging credentials." },
  { title: "Human escalation", detail: "Give a user a clear way to request a person, preserve the conversation context safely, and connect escalation to an owned support workflow.", acceptance: "One escalation creates one authorized support handoff, assigns an owner and records status without leaking internal routing." },
];

export default async function AiOperationsPage() {
  const { allowed } = await requireAdminAccess("ai.view");
  if (!allowed) redirect("/login?next=/admin/ai");
  const providerCredentialPresent = providerCredentialReady(process.env.DEEPSEEK_API_KEY);

  return <AdminShell title="AI operations"><OperationsNav/><div className="space-y-7">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Architecture workstream</p><h1 className="mt-2 font-serif text-4xl">AI operations preparation</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Prepare the provider, audience, cost and escalation contracts before connecting operational controls. This page shows credential presence only; it does not expose secrets, usage, balance or provider health.</p></header>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6" aria-labelledby="provider-readiness-title"><h2 id="provider-readiness-title" className="font-serif text-2xl text-navy">DeepSeek first provider</h2><p className="mt-3 text-sm leading-7 text-gray">Server credential: <strong className="text-navy">{providerCredentialPresent?"configured":"not configured"}</strong>. This only confirms a non-empty secret is available to the server; no connection or model request has been made.</p><p className="mt-2 text-sm leading-7 text-gray">Application requests remain unused until audience/context checks, rate limits, usage accounting and manual disable behavior are connected.</p></section>
    <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:p-6"><h2 className="font-semibold text-navy">Live AI operations are not verified here</h2><p className="mt-2 text-sm leading-7 text-gray">No provider is called, no setting is changed, no usage is read and no escalation is created from this preparation screen. The existence of an API route or stored setting does not establish working provider behavior or safe deployed authorization.</p></section>
    <AiUsagePolicyPreparation/>
    <section className="grid gap-4 lg:grid-cols-2">{workstreams.map(item=><article key={item.title} className="rounded-2xl border border-line bg-white p-5 sm:p-6"><h2 className="font-serif text-2xl text-navy">{item.title}</h2><p className="mt-3 text-sm leading-7 text-gray">{item.detail}</p><div className="mt-5 border-t border-line pt-4"><h3 className="text-xs font-semibold uppercase tracking-wide text-accent">Acceptance evidence</h3><p className="mt-2 text-sm leading-6 text-gray">{item.acceptance}</p></div></article>)}</section>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-6"><h2 className="font-serif text-2xl text-navy">Dependencies</h2><ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-gray"><li>Approved knowledge documents with explicit public/client audience and version controls.</li><li>Server-side provider adapter, secret handling, timeouts, retry limits and a normalized error response.</li><li>Per-user and per-conversation usage ledger with cost currency and balance-check evidence.</li><li>Human escalation owner, support case link, audit record and notification outbox.</li><li>Staging prompt-injection and cross-client isolation acceptance before public or client enablement.</li></ul><div className="mt-5 flex flex-wrap gap-3"><Link href="/admin/resources" className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-accent">Review knowledge resources</Link><Link href="/admin/support" className="rounded-xl border border-line px-4 py-3 text-sm font-semibold text-accent">Review support workflows</Link></div></section>
  </div></AdminShell>;
}
