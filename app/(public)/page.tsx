import Link from "next/link";
import ServiceCard from "@/components/ServiceCard";
import FAQAccordion from "@/components/FAQAccordion";
import PortfolioDevicePreview from "@/components/portfolio/PortfolioDevicePreview";
import { services } from "@/lib/services-data";
import { publicFaqs } from "@/lib/public-faqs";

const process = [
  { n: "01", title: "Discovery", body: "Tell us about your idea through our project form. We learn your goals, budget, and timeline." },
  { n: "02", title: "Proposal", body: "We scope the project and send a clear proposal covering what we'll build, how long it takes, and what it costs." },
  { n: "03", title: "Kickoff", body: "Once you approve and pay your deposit, we assign your dedicated development team." },
  { n: "04", title: "Build & Checkpoints", body: "We build in stages. You'll see progress at key milestones and can give feedback as we go." },
  { n: "05", title: "Review & Launch", body: "We test everything, you review the final product, and once you're happy, we launch." },
  { n: "06", title: "Support", body: "Need updates, fixes, or ongoing management after launch? We're still here." },
];

export const revalidate = 300;


export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative isolate overflow-hidden bg-gradient-to-b from-white to-pale pb-14 pt-10 sm:pb-20 sm:pt-14 lg:pb-20 lg:pt-16">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-10 h-72 w-72 rounded-full bg-blue-100/60 blur-3xl" />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-8 lg:grid-cols-[.86fr_1.14fr] lg:gap-12">
          <div className="max-w-xl">
            <p className="home-hero-tag mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-white/80 px-3.5 py-2 text-[10px] font-semibold uppercase tracking-[0.15em] text-navy shadow-sm sm:text-[11px]">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" /> Nigeria based · building for the world
            </p>
            <h1 className="font-serif text-[clamp(2.75rem,5.5vw,4.65rem)] leading-[1.02] tracking-[-0.035em] text-navy">
              We turn ideas into working solutions, <em className="italic text-accent">fast.</em>
            </h1>
            <p className="mt-5 max-w-lg text-base leading-7 text-gray sm:text-lg">
              From a first website to a custom software product, we help businesses and founders shape the right idea and bring it to life.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link href="/contact" className="brand-primary inline-flex min-h-12 items-center justify-center rounded-full px-6 py-3 text-sm font-semibold text-white transition hover:-translate-y-0.5 hover:brightness-110 hover:shadow-lg">
                Start a conversation
              </Link>
              <Link href="/portfolio" className="home-hero-secondary inline-flex min-h-12 items-center justify-center rounded-full border border-line bg-white/70 px-6 py-3 text-sm font-semibold text-navy transition hover:bg-white">
                Explore our work
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-t border-line pt-5 text-[11px] font-medium text-gray sm:text-xs">
              <span>Websites</span><span>Custom software</span><span>Mobile apps</span><span>Product design</span>
            </div>
          </div>

          <div className="min-w-0">
            <PortfolioDevicePreview />
            <div className="mt-4 flex flex-wrap items-end justify-between gap-3 px-1">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-[0.17em] text-accent">Concept study</p>
                <h2 className="mt-1 font-serif text-xl text-navy sm:text-2xl">CarePath · clinic booking</h2>
              </div>
              <Link href="/portfolio/carepath" className="text-xs font-semibold text-navy underline decoration-accent underline-offset-4 transition hover:text-accent sm:text-sm">
                View concept
              </Link>
            </div>
          </div>
        </div>
        <div className="relative mx-auto mt-12 max-w-6xl px-5 sm:px-8 lg:mt-16">
          <div className="grid gap-3 border-t border-line pt-5 sm:grid-cols-3 sm:gap-6">
            {[
              { title: "Small businesses", body: "Professional websites and useful digital tools." },
              { title: "Founders & startups", body: "MVPs and software shaped around your product." },
              { title: "Established teams", body: "Custom platforms that fit the way you work." },
            ].map((audience) => (
              <div key={audience.title} className="py-2 sm:py-3">
                <h2 className="text-sm font-semibold text-navy">{audience.title}</h2>
                <p className="mt-1 text-xs leading-5 text-gray sm:text-sm">{audience.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Services teaser */}
      <section id="services" className="mx-auto max-w-6xl px-6 py-24">
        <div className="mb-14 max-w-[640px]">
          <p className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
            <span className="inline-block h-px w-4 bg-accent" /> What We Build
          </p>
          <h2 className="font-serif text-[38px] leading-[1.15] text-navy">
            Custom software, <em className="italic text-accent">built around your business</em>, not the other
            way around.
          </h2>
          <p className="mt-3.5 text-[16.5px] text-gray">
            From a first idea to a full product, we design and build the tools your business actually needs.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <ServiceCard key={s.slug} service={s} />
          ))}
        </div>
      </section>

      {/* Process */}
      <section id="process" className="bg-pale py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mb-14 max-w-[640px]">
            <p className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
              <span className="inline-block h-px w-4 bg-accent" /> How We Work
            </p>
            <h2 className="font-serif text-[38px] leading-[1.15] text-navy">
              A clear process, <em className="italic text-accent">from first message to launch.</em>
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {process.map((step) => (
              <div key={step.n} className="flex gap-4 border-t border-line py-7">
                <div className="font-serif text-3xl leading-none text-accent">{step.n}</div>
                <div>
                  <h4 className="mb-1.5 text-base font-semibold text-navy">{step.title}</h4>
                  <p className="text-sm text-gray">{step.body}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About + team */}
      <section className="bg-pale py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid gap-14 lg:grid-cols-[1.05fr_.95fr] lg:items-start">
            <div>
              <p className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent"><span className="inline-block h-px w-4 bg-accent" /> About Meridian</p>
              <h2 className="font-serif text-[38px] leading-[1.15] text-navy">One team. One point of contact. <em className="italic text-accent">Handled end-to-end.</em></h2>
              <p className="mt-5 max-w-xl text-[16px] leading-7 text-gray">Meridian Solutions is a Nigerian software and digital delivery company building for businesses, founders, and teams in Nigeria and beyond. You work with one accountable team from discovery through delivery and support.</p>
              <Link href="/about" className="mt-7 inline-flex rounded-full bg-navy px-6 py-3 text-sm font-semibold text-white hover:bg-accent-dark">Meet Meridian</Link>
            </div>
            <div>
              <p className="mb-5 text-xs font-semibold uppercase tracking-[0.14em] text-accent">People behind the work</p>
              <div className="grid gap-3 sm:grid-cols-2">
                {[{name:"Bhadmus Ibrahim", role:"Founder & CEO", initials:"BI"},{name:"Sarafa Satar", role:"Lead DevOps Engineer", initials:"SS"},{name:"Ridwan Bakre", role:"Frontend Developer", initials:"RB"}].map((person) => <div key={person.name} className="rounded-2xl border border-line bg-white p-5"><div className="grid h-11 w-11 place-items-center rounded-full bg-pale text-xs font-semibold text-navy">{person.initials}</div><h3 className="mt-4 text-sm font-semibold text-navy">{person.name}</h3><p className="mt-1 text-xs text-gray">{person.role}</p></div>)}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="bg-pale py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto mb-14 max-w-[640px] text-center">
            <p className="mb-3.5 flex items-center justify-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
              <span className="inline-block h-px w-4 bg-accent" /> Questions
            </p>
            <h2 className="font-serif text-[38px] leading-[1.15] text-navy">
              A few things <em className="italic text-accent">people usually ask.</em>
            </h2>
          </div>
          <FAQAccordion items={publicFaqs} />
          <div className="mt-8 text-center"><Link href="/faq" className="text-sm font-semibold text-accent hover:underline">Read all frequently asked questions →</Link></div>
        </div>
      </section>
    </>
  );
}
