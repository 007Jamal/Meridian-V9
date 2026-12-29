import Link from "next/link";

export default function PortalAssistantPage() {
  return <div className="space-y-7">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Client support</p><h1 className="mt-2 font-serif text-4xl text-navy">Meridian assistant</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Get help understanding your Meridian workspace. AI assistance is not connected for client accounts yet.</p></header>
    <section className="max-w-3xl rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:p-7" aria-labelledby="assistant-unavailable-heading"><h2 id="assistant-unavailable-heading" className="font-serif text-2xl text-navy">AI responses are unavailable</h2><p className="mt-3 text-sm leading-7 text-gray">No model request is made from this page. Your project, invoice and document data are not loaded into an assistant, and provider usage or balance is not verified.</p><p className="mt-3 text-sm leading-7 text-gray">When AI assistance is enabled, Meridian will first verify which workspace context you are allowed to use, enforce usage limits and provide a route to a person.</p></section>
    <section className="max-w-3xl rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl text-navy">Talk to a person</h2><p className="mt-3 text-sm leading-7 text-gray">Prepare a support request for the Meridian team. Your subject will be set to “AI assistance”; you can edit it before review. Nothing is sent from this link.</p><Link href="/portal/support/new?topic=ai_assistance" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-navy px-5 py-3 text-sm font-semibold text-white">Prepare an AI assistance support request</Link></section>
  </div>;
}
