import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import ContactForm from "@/components/ContactForm";
import Link from "next/link";

export const metadata: Metadata = createPageMetadata("/contact");

export default function ContactPage() {
  return (
    <div className="public-page-shell">
      <section className="public-page-hero">
        <div className="public-page-hero-inner contact-hero-inner">
          <div>
            <p className="public-eyebrow"><span /> Start a conversation</p>
            <h1 className="public-page-title">Tell us where you’d like <em>to go.</em></h1>
            <p className="public-page-lede">A little context is enough to begin. Share what you’re building or what feels stuck, and we’ll get back to you with the next step.</p>
          </div>
          <div className="contact-side-note"><span className="contact-note-mark">01</span><p>Start with the idea.<br /><em>We’ll help shape the plan.</em></p><div><span>hello@meridiansolutions.agency</span><span>Usually replies within one business day</span></div></div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:px-8 sm:py-16 lg:grid-cols-[.72fr_1.28fr] lg:gap-14 lg:px-12 lg:py-20">
        <div className="contact-aside">
          <p className="public-eyebrow">Before you send</p>
          <h2 className="mt-3 font-serif text-2xl leading-tight tracking-[-.025em] text-navy sm:text-3xl">A simple first step, with no pressure.</h2>
          <p className="mt-3 text-sm leading-6 text-gray">You don’t need to have the whole thing figured out. Tell us the problem and we can work through the details together.</p>
          <div className="mt-6 space-y-4">
            <InfoRow title="Prefer to talk it through?" body="Prepare a consultation request with a preferred time." />
            <InfoRow title="What happens after?" body="We review your enquiry and reply with a clear next step." />
          </div>
          <Link href="/consultation" className="public-text-link mt-1">Request a consultation <span aria-hidden="true">→</span></Link>
        </div>
        <Suspense fallback={<div className="contact-form-card rounded-[22px] border p-6 text-sm text-gray sm:p-9">Loading form…</div>}>
          <ContactForm />
        </Suspense>
      </section>
    </div>
  );
}

function InfoRow({ title, body }: { title: string; body: string }) {
  return (
    <div className="contact-info-row flex items-start gap-3 border-t pt-4">
      <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pale text-accent"><span className="font-serif text-sm">→</span></div>
      <div><h3 className="text-xs font-semibold text-navy">{title}</h3><p className="mt-1 text-xs leading-5 text-gray">{body}</p></div>
    </div>
  );
}
