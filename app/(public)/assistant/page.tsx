import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("/assistant");

export default function PublicAssistantPage() {
  return <section className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
    <header className="max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Meridian assistance</p><h1 className="mt-3 font-serif text-4xl leading-tight text-navy sm:text-5xl">Get help finding your next step</h1><p className="mt-5 text-base leading-7 text-gray">AI assistance is not connected yet. No prompt or private account information is sent to a model from this page.</p></header>
    <section className="mt-8 max-w-3xl rounded-2xl border border-amber-300 bg-amber-50 p-5 sm:p-7" aria-labelledby="public-ai-unavailable"><h2 id="public-ai-unavailable" className="font-serif text-2xl text-navy">AI responses are unavailable</h2><p className="mt-3 text-sm leading-7 text-gray">Meridian is preparing approved public knowledge, context limits, usage controls and human escalation before enabling responses. You can browse current information below or contact the team.</p></section>
    <div className="mt-8 grid max-w-4xl gap-4 sm:grid-cols-2"><article className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl text-navy">Browse current information</h2><p className="mt-3 text-sm leading-7 text-gray">Review published answers and services while AI assistance is being prepared.</p><div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/faq">Frequently asked questions</Link><Link href="/services">Our services</Link></div></article><article className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl text-navy">Talk to Meridian</h2><p className="mt-3 text-sm leading-7 text-gray">Share your project with the team or request a consultation.</p><div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/contact">Contact Meridian</Link><Link href="/consultation">Request a consultation</Link></div></article></div>
  </section>;
}
