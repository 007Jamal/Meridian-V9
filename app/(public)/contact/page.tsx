import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import { Suspense } from "react";
import ContactForm from "@/components/ContactForm";
import Link from "next/link";


export const metadata: Metadata = createPageMetadata("/contact");

export default function ContactPage() {
  return (
    <section className="mx-auto max-w-6xl px-6 py-24">
      <div className="grid grid-cols-1 gap-14 lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <p className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
            <span className="inline-block h-px w-4 bg-accent" /> Let's Build Something
          </p>
          <h1 className="mb-4 font-serif text-[38px] leading-[1.15] text-navy">
            Tell us about your <em className="italic text-accent">idea or project.</em>
          </h1>
          <p className="mb-8 text-[16.5px] text-gray">
            We'll get back to you with next steps, usually within 24 hours.
          </p>

          <InfoRow title="Email" body="hello@meridiansolutions.agency" />
          <InfoRow title="Prefer to talk it through?" body="Prepare a consultation request with your preferred time" />
          <Link href="/consultation" className="mb-5 inline-flex text-sm font-semibold text-accent">Request a consultation</Link>
          <InfoRow title="Response time" body="We reply within 24 hours, Monday to Friday" />
        </div>

        <Suspense fallback={<div className="rounded-2xl bg-pale p-9 text-sm text-gray">Loading form…</div>}>
          <ContactForm />
        </Suspense>
      </div>
    </section>
  );
}

function InfoRow({ title, body }: { title: string; body: string }) {
  return (
    <div className="mb-5 flex items-start gap-3.5">
      <div className="flex h-[38px] w-[38px] flex-shrink-0 items-center justify-center rounded-[10px] bg-pale">
        <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#3d6fd1" strokeWidth="1.8">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 6v6l4 2" />
        </svg>
      </div>
      <div>
        <h5 className="text-[14.5px] font-semibold text-navy">{title}</h5>
        <p className="text-[13.5px] text-gray">{body}</p>
      </div>
    </div>
  );
}
