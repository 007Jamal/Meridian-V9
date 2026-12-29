import Link from "next/link";
import FAQAccordion from "@/components/FAQAccordion";
import { publicFaqs } from "@/lib/public-faqs";
import { createPageMetadata } from "@/lib/seo";

export const metadata = createPageMetadata("/faq");

export default function FAQPage() {
  return <main className="mx-auto max-w-4xl px-6 py-20 sm:py-24">
    <Link href="/" className="text-sm font-semibold text-accent hover:underline">← Back to home</Link>
    <header className="mx-auto mb-12 mt-8 max-w-2xl text-center">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Frequently asked questions</p>
      <h1 className="mt-3 font-serif text-4xl leading-tight text-navy sm:text-5xl">Clear answers before you start.</h1>
      <p className="mt-4 text-base leading-7 text-gray">Here are common questions about Meridian's services, project process, pricing and client security. Your issued proposal and signed agreement govern the terms for your engagement.</p>
    </header>
    <FAQAccordion items={publicFaqs}/>
    <section className="mt-14 rounded-2xl border border-line bg-pale p-6 text-center sm:p-8">
      <h2 className="font-serif text-2xl text-navy">Still have a question?</h2>
      <p className="mt-2 text-sm leading-6 text-gray">Tell us what you’re trying to solve, and we’ll help you figure out the next step.</p>
      <Link href="/contact" className="mt-5 inline-flex rounded-full bg-navy px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent-dark">Contact Meridian</Link>
    </section>
  </main>;
}
