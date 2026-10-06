import Link from "next/link";
import DotBlob from "@/components/DotBlob";
import ServiceCard from "@/components/ServiceCard";
import FAQAccordion from "@/components/FAQAccordion";
import { services } from "@/lib/services-data";

const process = [
  { n: "01", title: "Discovery", body: "Tell us about your idea through our project form. We learn your goals, budget, and timeline." },
  { n: "02", title: "Proposal", body: "We scope the project and send a clear proposal covering what we'll build, how long it takes, and what it costs." },
  { n: "03", title: "Kickoff", body: "Once you approve and pay your deposit, we assign your dedicated development team." },
  { n: "04", title: "Build & Checkpoints", body: "We build in stages. You'll see progress at key milestones and can give feedback as we go." },
  { n: "05", title: "Review & Launch", body: "We test everything, you review the final product, and once you're happy, we launch." },
  { n: "06", title: "Support", body: "Need updates, fixes, or ongoing management after launch? We're still here." },
];

const faqs = [
  { q: "What services do you offer?", a: "We build custom web and mobile applications, SaaS products, MVPs for startups, ecommerce platforms, WordPress websites, and offer hosting and maintenance for existing sites. Whatever stage your idea is at, we can help." },
  { q: "How is pricing determined?", a: "Every project is different, so we don't use flat pricing. Tell us what you're building, and we'll send a clear, fixed-price proposal based on the scope. No hidden fees, no surprise invoices." },
  { q: "How long does a typical project take?", a: "Most projects take around 3 to 6 weeks from kickoff to launch, depending on complexity. We'll give you a specific timeline estimate as part of your proposal." },
  { q: "Do I need to pay upfront?", a: "It's your choice. You can pay the full project fee upfront, or split it across milestones with a deposit to begin. Either way, you'll always know exactly what you're paying for and when." },
  { q: "Can I trust you with my project?", a: "Every project runs on a signed agreement covering scope, confidentiality, and payment terms, and your final files and IP are transferred to you on completion. Work is delivered in milestones, so you can review progress before releasing further payment." },
  { q: "What if I don't know exactly what I need?", a: "That's completely normal. Tell us the problem you're trying to solve in the contact form, and we'll help shape it into the right solution during a discovery conversation. No technical knowledge required on your end." },
  { q: "How many revisions are included?", a: "Each project includes a set number of revision rounds per milestone, agreed upfront in your proposal. This keeps the process fair for both sides while still giving you room to fine-tune the result." },
  { q: "Do you offer support after launch?", a: "Yes. Every project includes a warranty period for post-launch fixes, and we offer ongoing care plans for updates, hosting, and maintenance if you want us to keep managing things long-term." },
  { q: "How do you keep my project and data secure?", a: "Every engagement is covered by a signed confidentiality agreement, and account access is limited to only what's needed to complete your project. Your client account uses a secure magic-link sign-in flow. We never ask for a password, and access is tied to your verified email address." },
];

export const revalidate = 300;


export default function HomePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white to-pale pt-24 text-center">
        <DotBlob size={420} className="left-1/2 top-[-40px] -ml-[210px] opacity-40" />
        <div className="relative z-10 mx-auto max-w-6xl px-6">
          <svg width="30" height="30" viewBox="0 0 24 24" fill="none" className="mx-auto mb-6">
            <path
              d="M12 2v6M12 16v6M2 12h6M16 12h6M5 5l4 4M15 15l4 4M19 5l-4 4M9 15l-4 4"
              stroke="#3d6fd1"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <p className="mb-3.5 flex items-center justify-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
            <span className="inline-block h-px w-4 bg-accent" /> Meridian Solutions
          </p>
          <h1 className="mx-auto max-w-[760px] font-serif text-[52px] leading-[1.14] text-navy">
            We turn ideas into working solutions, <em className="italic text-ink">fast.</em>
          </h1>
          <p className="mx-auto mt-5 max-w-[520px] text-[17px] text-gray">
            From small businesses going online to founders launching their first product, we build custom
            websites, apps, and software that move at the speed of your business.
          </p>
          <div className="mt-8 flex justify-center">
            <Link
              href="/contact"
              className="rounded-full bg-navy px-7 py-3.5 text-[15px] font-semibold text-white transition hover:-translate-y-0.5 hover:bg-accent-dark hover:shadow-lg"
            >
              Start Your Project
            </Link>
          </div>
        </div>

        <div className="relative z-10 mx-auto mt-14 max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-4 rounded-t-[36px] bg-sky px-6 pt-14 sm:grid-cols-3">
            {[
              { n: 1, title: "Small Businesses", body: "Get online properly: fast, professional sites and booking systems." },
              { n: 2, title: "Founders & Startups", body: "Turn your idea into a working MVP or SaaS product." },
              { n: 3, title: "Established Businesses", body: "Custom tools and platforms shaped around how you work." },
            ].map((a) => (
              <div key={a.n} className="relative rounded-t-2xl bg-white px-6 pb-10 pt-9 text-center">
                <div className="absolute left-1/2 top-[-19px] flex h-[38px] w-[38px] -translate-x-1/2 items-center justify-center rounded-full border border-line bg-white font-serif text-[17px] text-navy shadow-md">
                  {a.n}
                </div>
                <h4 className="mb-2 mt-2 font-serif text-xl text-navy">{a.title}</h4>
                <p className="text-[12.5px] text-gray">{a.body}</p>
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

      {/* Selected work */}
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="mb-12 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-[640px]">
            <p className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent"><span className="inline-block h-px w-4 bg-accent" /> Selected Work</p>
            <h2 className="font-serif text-[38px] leading-[1.15] text-navy">Work that starts with the <em className="italic text-accent">problem.</em></h2>
            <p className="mt-3.5 text-[16.5px] text-gray">We publish real work when it is ready. Until then, we keep concept work clearly labelled rather than dressing it up as client results.</p>
          </div>
          <Link href="/portfolio" className="text-sm font-semibold text-navy underline underline-offset-4">View all work</Link>
        </div>
        <Link href="/portfolio/carepath" className="group block overflow-hidden rounded-[28px] border border-line bg-white transition hover:-translate-y-0.5 hover:shadow-xl">
          <div className="grid lg:grid-cols-[1.1fr_.9fr]">
            <div className="min-h-[280px] bg-gradient-to-br from-pale via-sky to-white p-8 sm:p-12">
              <span className="rounded-full border border-line bg-white px-3 py-1 text-[11px] font-semibold text-accent">Concept Project</span>
              <div className="mt-10 rounded-2xl border border-line bg-white p-5 shadow-lg">
                <div className="mb-4 flex items-center justify-between"><div className="h-2 w-28 rounded bg-pale" /><div className="h-7 w-7 rounded-full bg-pale" /></div>
                <div className="grid gap-3 sm:grid-cols-3"><div className="h-24 rounded-xl bg-pale" /><div className="h-24 rounded-xl bg-pale" /><div className="h-24 rounded-xl bg-pale" /></div>
              </div>
            </div>
            <div className="flex flex-col justify-center p-8 sm:p-12">
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">SaaS Concept</p>
              <h3 className="mt-2 font-serif text-3xl text-navy">CarePath: Clinic Booking System</h3>
              <p className="mt-4 text-sm leading-6 text-gray">A concept for a modern appointment booking and patient management platform designed around the practical needs of small clinics.</p>
              <span className="mt-7 text-sm font-semibold text-navy transition group-hover:text-accent">Explore concept</span>
            </div>
          </div>
        </Link>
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
          <FAQAccordion items={faqs} />
        </div>
      </section>
    </>
  );
}
