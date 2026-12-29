import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("/assistant");

export default function PublicAssistantPage() {
  return (
    <div className="public-page-shell">
      <section className="public-page-hero"><div className="public-page-hero-inner assistant-hero-inner">
        <div><p className="public-eyebrow"><span /> Meridian assistance</p><h1 className="public-page-title">A clearer next step <em>starts here.</em></h1><p className="public-page-lede">Browse current information, or speak with our team. We’re preparing AI assistance with approved public knowledge and clear human support.</p></div>
        <div className="assistant-status-card"><span className="assistant-status-dot" /><div><p>AI assistance</p><strong>Being prepared</strong></div><span className="assistant-status-rule" /></div>
      </div></section>
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="assistant-unavailable rounded-[20px] border p-5 sm:p-7"><p className="public-eyebrow">Service status</p><h2 className="mt-3 font-serif text-2xl text-navy">AI responses are not connected yet.</h2><p className="mt-2 max-w-3xl text-sm leading-7 text-gray">No prompt or private account information is sent to a model from this page. We’re preparing approved public knowledge, context limits, usage controls and human escalation before enabling responses.</p></div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2"><article className="assistant-link-card"><span className="assistant-card-index">01 / Find information</span><h2>Browse current information</h2><p>Read published answers and review the services we currently offer.</p><div><Link href="/faq">Frequently asked questions <span aria-hidden="true">→</span></Link><Link href="/services">Our services <span aria-hidden="true">→</span></Link></div></article><article className="assistant-link-card"><span className="assistant-card-index">02 / Speak to a person</span><h2>Talk to Meridian</h2><p>Share your project or prepare a consultation request with our team.</p><div><Link href="/contact">Contact Meridian <span aria-hidden="true">→</span></Link><Link href="/consultation">Request a consultation <span aria-hidden="true">→</span></Link></div></article></div>
      </section>
    </div>
  );
}
