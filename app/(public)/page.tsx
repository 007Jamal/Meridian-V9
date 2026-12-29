import Link from "next/link";
import ServiceCard from "@/components/ServiceCard";
import FAQAccordion from "@/components/FAQAccordion";
import ConceptShowcase from "@/components/portfolio/ConceptShowcase";
import { services } from "@/lib/services-data";
import { publicFaqs } from "@/lib/public-faqs";

export const revalidate = 300;

const process = [
  { n: "01", title: "Get clear", body: "We understand the goal, the people it serves, and the problem worth solving." },
  { n: "02", title: "Shape the plan", body: "You get a practical scope, a considered direction, and a delivery plan you can follow." },
  { n: "03", title: "Build together", body: "We make progress visible, review the important decisions, and launch when it is ready." },
];

export default function HomePage() {
  return (
    <>
      <section className="home-hero relative isolate overflow-hidden">
        <div aria-hidden="true" className="home-hero-glow pointer-events-none absolute -right-48 -top-56 h-[38rem] w-[38rem] rounded-full" />
        <div className="relative mx-auto max-w-7xl px-5 pb-16 pt-16 sm:px-8 sm:pb-20 sm:pt-24 lg:px-12 lg:pb-24 lg:pt-28">
          <div className="mx-auto max-w-5xl text-center">
            <p className="home-eyebrow mx-auto mb-7 inline-flex items-center gap-2.5 rounded-full border px-4 py-2 text-[10px] font-semibold uppercase tracking-[.19em] sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Independent digital studio <span className="opacity-35">/</span> Nigeria &amp; worldwide
            </p>
            <h1 className="home-title mx-auto max-w-[980px] font-serif text-[clamp(3.2rem,8.2vw,7.2rem)] leading-[.94] tracking-[-.055em]">
              Good ideas deserve <em className="home-title-accent italic">great software.</em>
            </h1>
            <p className="home-lede mx-auto mt-7 max-w-2xl text-base leading-7 sm:mt-8 sm:text-lg sm:leading-8">
              We design and build the websites, apps, and digital products that help ambitious teams do their best work.
            </p>
            <div className="mt-8 flex flex-col justify-center gap-3 sm:mt-9 sm:flex-row">
              <Link href="/contact" className="home-primary inline-flex min-h-12 items-center justify-center gap-3 rounded-full px-6 py-3 text-sm font-semibold">
                Tell us what you have in mind <span aria-hidden="true">→</span>
              </Link>
              <Link href="#selected-work" className="home-secondary inline-flex min-h-12 items-center justify-center rounded-full border px-6 py-3 text-sm font-semibold">
                Explore selected concepts
              </Link>
            </div>
            <div className="home-proofline mx-auto mt-14 grid max-w-3xl grid-cols-2 gap-x-5 gap-y-4 border-t pt-6 text-left sm:mt-16 sm:grid-cols-4 sm:gap-0">
              {[
                ["01", "Clear thinking"], ["02", "Made for people"], ["03", "Built to last"], ["04", "Support after launch"],
              ].map(([n, label]) => (
                <div key={n} className="flex items-center gap-2.5 sm:justify-center sm:border-r last:sm:border-r-0">
                  <span className="font-serif text-xs text-accent">{n}</span><span className="text-[11px] font-medium sm:text-xs">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="selected-work" className="home-work-section scroll-mt-20 py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-9 flex flex-col gap-5 sm:mb-12 sm:flex-row sm:items-end sm:justify-between">
            <div className="max-w-2xl">
              <p className="home-section-label mb-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.2em] sm:text-[11px]"><span className="h-px w-7 bg-accent" /> A glimpse of what’s possible</p>
              <h2 className="home-section-title font-serif text-4xl leading-[1.02] tracking-[-.04em] sm:text-5xl lg:text-[4.2rem]">The work should <em className="italic text-accent">speak for itself.</em></h2>
            </div>
            <p className="home-section-copy max-w-sm text-sm leading-6 sm:text-[15px]">A few product directions, shown across real screen sizes. These are clearly marked concept studies, not launched client products.</p>
          </div>
          <ConceptShowcase />
          <div className="mt-8 flex flex-col items-start justify-between gap-4 border-t pt-5 sm:flex-row sm:items-center">
            <p className="home-note text-xs leading-5">Concepts help make the craft tangible. Your product starts with your people and your goals.</p>
            <Link href="/portfolio" className="home-inline-link text-sm font-semibold">See the portfolio <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>

      <section id="services" className="home-services-section py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-10 grid gap-5 lg:mb-12 lg:grid-cols-[1.2fr_.8fr] lg:items-end">
            <div className="max-w-3xl">
              <p className="home-section-label mb-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.2em] sm:text-[11px]"><span className="h-px w-7 bg-accent" /> What we do</p>
              <h2 className="home-section-title font-serif text-4xl leading-[1.02] tracking-[-.04em] sm:text-5xl lg:text-[4.2rem]">One thoughtful team, <em className="italic text-accent">from first sketch to launch.</em></h2>
            </div>
            <p className="home-section-copy max-w-md text-sm leading-6 sm:text-[15px]">Find the right starting point. We’ll help you make the next decision when you know what you need.</p>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {services.filter((service) => !service.comingSoon).slice(0, 6).map((service) => <ServiceCard key={service.slug} service={service} />)}
          </div>
          <Link href="/services" className="home-inline-link mt-7 inline-flex text-sm font-semibold">All services <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <section id="process" className="home-process-section py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mb-10 max-w-3xl lg:mb-12">
            <p className="home-section-label mb-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.2em] sm:text-[11px]"><span className="h-px w-7 bg-accent" /> How we work</p>
            <h2 className="home-section-title font-serif text-4xl leading-[1.02] tracking-[-.04em] sm:text-5xl lg:text-[4.2rem]">A good process makes <em className="italic text-accent">good work possible.</em></h2>
          </div>
          <div className="grid gap-0 border-y sm:grid-cols-3 sm:divide-x">
            {process.map((step) => (
              <article key={step.n} className="home-process-card grid grid-cols-[46px_1fr] gap-3 border-b py-6 last:border-b-0 sm:grid-cols-1 sm:border-b-0 sm:px-6 sm:py-7 first:sm:pl-0 last:sm:pr-0">
                <span className="font-serif text-2xl text-accent">{step.n}</span>
                <div><h3 className="home-section-title text-base font-semibold sm:mt-5 sm:text-lg">{step.title}</h3><p className="home-section-copy mt-2 max-w-xs text-sm leading-6">{step.body}</p></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="home-about-section py-16 sm:py-20 lg:py-24">
        <div className="mx-auto grid max-w-7xl gap-8 px-5 sm:px-8 lg:grid-cols-[1.1fr_.9fr] lg:items-center lg:gap-16 lg:px-12">
          <div>
            <p className="home-section-label mb-4 flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[.2em] sm:text-[11px]"><span className="h-px w-7 bg-accent" /> A little about Meridian</p>
            <h2 className="home-section-title max-w-2xl font-serif text-4xl leading-[1.02] tracking-[-.04em] sm:text-5xl lg:text-[4.2rem]">A steady partner for <em className="italic text-accent">important work.</em></h2>
            <p className="home-section-copy mt-5 max-w-xl text-sm leading-7 sm:text-base">Meridian Solutions is a Nigerian software and digital delivery company working with businesses, founders, and teams in Nigeria and beyond. You get one accountable team from the first conversation through delivery and support.</p>
            <Link href="/about" className="home-inline-link mt-6 inline-flex text-sm font-semibold">Meet Meridian <span aria-hidden="true">→</span></Link>
          </div>
          <div className="home-about-card rounded-[22px] border p-6 sm:p-8">
            <p className="home-section-label text-[10px] font-semibold uppercase tracking-[.2em]">The way we see it</p>
            <p className="home-quote mt-5 font-serif text-[1.7rem] leading-[1.17] tracking-[-.025em] sm:text-[2.15rem]">“Technology should make the next step clearer, not make the work harder.”</p>
            <div className="mt-7 flex items-center gap-3 border-t pt-5">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-xs font-semibold text-white">MS</span>
              <div><p className="home-section-title text-sm font-semibold">Meridian Solutions</p><p className="home-section-copy mt-1 text-xs">Product thinking, made practical.</p></div>
            </div>
          </div>
        </div>
      </section>

      <section id="faq" className="home-faq-section py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="mx-auto mb-9 max-w-3xl text-center sm:mb-12">
            <p className="home-section-label mb-4 flex items-center justify-center gap-3 text-[10px] font-semibold uppercase tracking-[.2em] sm:text-[11px]"><span className="h-px w-7 bg-accent" /> Questions, answered</p>
            <h2 className="home-section-title font-serif text-4xl leading-[1.02] tracking-[-.04em] sm:text-5xl lg:text-[4.2rem]">Good to know <em className="italic text-accent">before we begin.</em></h2>
          </div>
          <FAQAccordion items={publicFaqs.slice(0, 5)} />
          <div className="mt-7 text-center"><Link href="/faq" className="home-inline-link text-sm font-semibold">Visit the help centre <span aria-hidden="true">→</span></Link></div>
        </div>
      </section>

      <section className="home-cta-section px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <div className="home-cta-panel relative mx-auto max-w-7xl overflow-hidden rounded-[26px] px-6 py-12 text-center sm:rounded-[32px] sm:px-12 sm:py-16 lg:px-20 lg:py-20">
          <div aria-hidden="true" className="home-cta-glow pointer-events-none absolute -right-24 -top-36 h-80 w-80 rounded-full" />
          <div className="relative mx-auto max-w-3xl">
            <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-white/55 sm:text-[11px]">Whenever you’re ready</p>
            <h2 className="mt-4 font-serif text-4xl leading-[1.02] tracking-[-.04em] text-white sm:text-5xl lg:text-[4.3rem]">Let’s make something <em className="italic text-[#a9c4ff]">work beautifully.</em></h2>
            <p className="mx-auto mt-5 max-w-xl text-sm leading-6 text-white/70 sm:text-base sm:leading-7">Tell us where you want to go. We’ll help you figure out the best way to get there.</p>
            <Link href="/contact" className="mt-7 inline-flex min-h-12 items-center justify-center gap-3 rounded-full bg-white px-6 py-3 text-sm font-semibold text-[#101e39] transition-[transform,background-color] duration-200 hover:-translate-y-0.5 hover:bg-[#eef3ff]">Start a conversation <span aria-hidden="true">→</span></Link>
          </div>
        </div>
      </section>
    </>
  );
}
