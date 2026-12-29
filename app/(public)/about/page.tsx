import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";
import DotBlob from "@/components/DotBlob";


export const metadata: Metadata = createPageMetadata("/about");

export default function AboutPage() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-6 py-24">
        <div className="grid grid-cols-1 items-center gap-14 lg:grid-cols-2">
          <div>
            <p className="mb-3.5 flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
              <span className="inline-block h-px w-4 bg-accent" /> About Meridian Solutions
            </p>
            <h1 className="mb-5 font-serif text-[38px] leading-[1.15] text-navy">
              Closing the gap between an idea <em className="italic text-accent">and something real.</em>
            </h1>
            <p className="mb-4 text-base text-gray">
              Meridian Solutions was founded to close the gap between having an idea and having something
              real. Too many businesses and founders get stuck, either without the technical skill to build,
              or without a team they can trust to deliver.
            </p>
            <p className="mb-7 text-base text-gray">
              We built Meridian to be that team: a dedicated network of experienced developers, led by a
              hands-on founder who's personally involved in every project from proposal to launch.
            </p>

            <div className="flex items-center gap-4 rounded-2xl bg-pale p-6">
              <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-accent to-navy font-serif text-[22px] text-white">
                B
              </div>
              <div>
                <div className="text-[15px] font-semibold text-navy">Bhadmus Ibrahim</div>
                <div className="text-[13px] text-gray">Founder & CEO, Meridian Solutions</div>
              </div>
              <a
                href="mailto:hello@meridiansolutions.agency"
                aria-label="Email Meridian Solutions"
                className="ml-auto flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-navy transition hover:-translate-y-0.5 hover:bg-accent"
              >
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </svg>
              </a>
            </div>
          </div>

          <div className="relative flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl bg-navy p-10">
            <DotBlob size={280} color="#ffffff" className="left-[-40px] top-[-40px] opacity-25" />
            <div className="relative z-10 mb-5 flex h-[76px] w-[76px] items-center justify-center rounded-full border-[3px] border-white/25 bg-gradient-to-br from-accent to-[#1c3a67] font-serif text-3xl text-white">
              B
            </div>
            <p className="relative z-10 font-serif text-[22px] italic leading-snug text-white">
              "I'm personally involved in every project, from your first conversation to final launch."
            </p>
          </div>
        </div>
      </section>

      <section id="team" className="bg-pale py-24">
        <div className="mx-auto max-w-6xl px-6">
          <div className="mx-auto mb-14 max-w-[640px] text-center">
            <p className="mb-3.5 flex items-center justify-center gap-2 text-[13px] font-semibold uppercase tracking-[0.14em] text-accent">
              <span className="inline-block h-px w-4 bg-accent" /> Our Team
            </p>
            <h2 className="font-serif text-[38px] leading-[1.15] text-navy">
              The people <em className="italic text-accent">behind the work.</em>
            </h2>
            <p className="mt-3.5 text-[16.5px] text-gray">
              A snapshot of our core team. Meridian also works with a growing network of trusted developers
              and specialists beyond what's shown here.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
            {[
              { name: "Bhadmus Ibrahim", role: "Founder & CEO", initials: "BI" },
              { name: "Sarafa Satar", role: "Lead DevOps Engineer", initials: "SS" },
              { name: "Ridwan Bakre", role: "Frontend Developer", initials: "RB" },
            ].map((person) => (
              <div key={person.name} className="rounded-card border border-line bg-white p-8 text-center">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-pale text-lg font-semibold text-navy">
                  {person.initials}
                </div>
                <div className="mb-1 text-[15px] font-semibold text-navy">{person.name}</div>
                <div className="text-[13px] text-gray">{person.role}</div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
