import type { Metadata } from "next";
import Link from "next/link";
import ConsultationPreparation from "@/components/portal/ConsultationPreparation";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("/consultation", {
  title: "Request a Consultation",
  description: "Prepare a consultation request with Meridian Solutions. Your preferred time is not confirmed until availability is checked.",
});

export default function ConsultationPage() {
  return <section className="mx-auto max-w-6xl px-6 py-20 sm:py-24">
    <Link href="/services" className="text-sm font-semibold text-accent">Back to services</Link>
    <header className="mt-5 max-w-3xl"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Start a conversation</p><h1 className="mt-2 font-serif text-4xl leading-tight text-navy sm:text-5xl">Request a consultation</h1><p className="mt-4 text-base leading-7 text-gray">Share your preferred time and what you want to discuss. This preview is not sent, no time is reserved, and Meridian must confirm availability before a meeting is booked.</p></header>
    <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_0.55fr] lg:items-start"><ConsultationPreparation publicMode/><aside className="rounded-2xl border border-line bg-pale p-5 sm:p-6"><h2 className="font-serif text-xl text-navy">What happens next</h2><ol className="mt-4 list-decimal space-y-3 pl-5 text-sm leading-6 text-gray"><li>Prepare the date, time zone and topic that work for you.</li><li>Review your contact details and request.</li><li>After booking requests are connected, Meridian will check availability and confirm the time.</li></ol><p className="mt-5 text-sm leading-6 text-gray">For a general project enquiry, use the <Link href="/contact" className="font-semibold text-accent">contact form</Link>.</p></aside></div>
  </section>;
}
