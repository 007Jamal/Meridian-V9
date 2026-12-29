import Link from "next/link";
import FAQAccordion from "@/components/FAQAccordion";
import { publicFaqs } from "@/lib/public-faqs";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/faq");

export default function FAQPage() {
  return (
    <div className="public-page-shell">
      <section className="public-page-hero">
        <div className="public-page-hero-inner faq-hero-inner">
          <div><p className="public-eyebrow"><span /> The help centre</p><h1 className="public-page-title">Clear answers, <em>before we begin.</em></h1><p className="public-page-lede">Here are common questions about Meridian’s services, project process, pricing and client security. Your issued proposal and signed agreement govern the terms for your engagement.</p></div>
          <div className="faq-side-card"><span>Good to know</span><p>Start with what you know. We’ll work through the rest together.</p></div>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <FAQAccordion items={publicFaqs} />
        <section className="faq-contact-card mt-12 flex flex-col gap-5 rounded-[20px] border p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div><p className="public-eyebrow">Still have a question?</p><h2 className="mt-2 font-serif text-2xl text-navy">Talk it through with us.</h2><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Tell us what you’re trying to solve, and we’ll help you figure out the next step.</p></div>
          <Link href="/contact" className="home-primary inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold text-white">Contact Meridian <span aria-hidden="true">→</span></Link>
        </section>
      </section>
    </div>
  );
}
