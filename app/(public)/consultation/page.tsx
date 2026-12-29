import type { Metadata } from "next";
import Link from "next/link";
import ConsultationPreparation from "@/components/portal/ConsultationPreparation";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("/consultation", {
  title: "Request a Consultation",
  description: "Prepare a consultation request with Meridian Solutions. Your preferred time is not confirmed until availability is checked.",
});

export default function ConsultationPage() {
  return (
    <div className="public-page-shell">
      <section className="public-page-hero"><div className="public-page-hero-inner consultation-hero-inner">
        <div><p className="public-eyebrow"><span /> Start a conversation</p><h1 className="public-page-title">Make space to <em>think it through.</em></h1><p className="public-page-lede">Share your preferred time and what you’d like to discuss. We’ll check availability and confirm the time before anything is booked.</p></div>
        <div className="consultation-step-card"><span>01</span><p>A useful conversation starts with a clear question, not a perfect plan.</p></div>
      </div></section>
      <section className="mx-auto max-w-7xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="grid gap-4 lg:grid-cols-[1fr_.42fr] lg:items-start"><ConsultationPreparation publicMode /><aside className="consultation-next-card"><p className="public-eyebrow">What happens next</p><ol><li>Prepare the date, time zone and topic that work for you.</li><li>Review your contact details and request.</li><li>Meridian checks availability and confirms a time once booking is connected.</li></ol><p>For a general project enquiry, use the <Link href="/contact">contact form <span aria-hidden="true">→</span></Link>.</p><span className="consultation-notice">Your preferred time is not reserved by this preview.</span></aside></div>
      </section>
    </div>
  );
}
