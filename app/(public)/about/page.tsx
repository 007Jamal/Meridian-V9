import type { Metadata } from "next";
import Link from "next/link";
import { createPageMetadata } from "@/lib/seo";
import MeridianMark from "@/components/brand/MeridianMark";

export const metadata: Metadata = createPageMetadata("/about");

const people = [
  { name: "Bhadmus Ibrahim", role: "Founder & CEO", initials: "BI" },
  { name: "Sarafa Satar", role: "Lead DevOps Engineer", initials: "SS" },
  { name: "Ridwan Bakre", role: "Frontend Developer", initials: "RB" },
];

export default function AboutPage() {
  return (
    <div className="public-page-shell">
      <section className="public-page-hero">
        <div className="public-page-hero-inner">
          <div>
            <p className="public-eyebrow"><span /> About Meridian</p>
            <h1 className="public-page-title">From a good idea to <em>something real.</em></h1>
            <p className="public-page-lede">We bring product thinking and engineering together so the technology behind your work makes the next step easier.</p>
          </div>
          <aside className="about-founder-card">
            <div className="about-founder-mark"><MeridianMark size={74} className="h-14 w-14 text-white sm:h-[74px] sm:w-[74px]" /></div>
            <p className="public-eyebrow">A note from our founder</p>
            <p className="about-founder-quote">“I’m personally involved in every project, from your first conversation to final launch.”</p>
            <div className="about-founder-byline"><span className="about-initials">BI</span><span><strong>Bhadmus Ibrahim</strong><small>Founder &amp; CEO</small></span><a href="mailto:hello@meridiansolutions.agency" aria-label="Email Meridian Solutions">→</a></div>
          </aside>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-10 px-5 py-14 sm:px-8 sm:py-16 lg:grid-cols-[.8fr_1.2fr] lg:gap-20 lg:px-12 lg:py-20">
        <div><p className="public-eyebrow">Why we’re here</p><h2 className="mt-4 max-w-md font-serif text-3xl leading-[1.08] tracking-[-.035em] text-navy sm:text-4xl">The right team can make a difficult idea <em className="italic text-accent">feel possible.</em></h2></div>
        <div className="max-w-2xl space-y-4 text-sm leading-7 text-gray sm:text-base sm:leading-8">
          <p>Too many businesses and founders get stuck between a promising idea and a dependable digital product. They may not have the technical skill to build, or a team they can trust to deliver.</p>
          <p>Meridian Solutions was created to close that gap. We are a Nigerian software and digital delivery company working with businesses, founders and teams in Nigeria and beyond.</p>
          <p>You work with one accountable team from discovery through delivery and support. We bring experienced developers and specialists together around the needs of each project, with a clear process and honest communication.</p>
          <Link href="/services" className="public-text-link pt-1">See how we can help <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section className="about-principles py-14 sm:py-16 lg:py-20">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-8 max-w-2xl"><p className="public-eyebrow">How we show up</p><h2 className="mt-3 font-serif text-3xl tracking-[-.035em] text-navy sm:text-4xl">Good work needs more than good code.</h2></div>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ["01", "Start with the problem", "Understand the people and the work before deciding what to build."],
              ["02", "Keep the work clear", "Make scope, decisions and progress easy to understand."],
              ["03", "Stay accountable", "Take responsibility from the first conversation through support."],
            ].map(([number, title, copy]) => <article key={number} className="about-principle-card"><span>{number}</span><h3>{title}</h3><p>{copy}</p></article>)}
          </div>
        </div>
      </section>

      <section id="team" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 sm:py-16 lg:px-12 lg:py-20">
        <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><div><p className="public-eyebrow">People behind the work</p><h2 className="mt-3 font-serif text-3xl tracking-[-.035em] text-navy sm:text-4xl">A small team, <em className="italic text-accent">made to work together.</em></h2></div><p className="max-w-md text-sm leading-6 text-gray">A snapshot of our core team. We also work with a growing network of trusted developers and specialists.</p></div>
        <div className="grid gap-3 sm:grid-cols-3">{people.map((person, index) => <article key={person.name} className="about-person-card"><div className={`about-person-monogram about-person-monogram-${index}`}>{person.initials}</div><div><h3>{person.name}</h3><p>{person.role}</p></div><span className="ml-auto text-accent" aria-hidden="true">→</span></article>)}</div>
      </section>

      <section className="mx-auto max-w-7xl px-5 pb-16 sm:px-8 sm:pb-20 lg:px-12"><div className="about-contact-banner"><div><p className="public-eyebrow">Have something in mind?</p><h2 className="mt-3 font-serif text-3xl leading-tight tracking-[-.03em] text-white sm:text-4xl">Let’s find the best way to bring it to life.</h2></div><Link href="/contact" className="about-contact-link">Talk to Meridian <span aria-hidden="true">→</span></Link></div></section>
    </div>
  );
}
