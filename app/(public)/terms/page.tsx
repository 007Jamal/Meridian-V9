import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("/terms", { robots: { index: false, follow: true } });

export default function TermsPage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="mb-6 font-serif text-[38px] text-navy">Terms of Service</h1>
      <p className="text-gray">Our public terms are being prepared and reviewed. The supplied template is not approved as terms.</p>
      <section className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-6"><h2 className="font-semibold text-navy">Publication pending</h2><p className="mt-2 text-sm leading-7 text-gray">The draft still contains placeholders for effective and update dates, governing country and jurisdiction, and contact email. It requires qualified legal review before publication.</p></section>
      <section className="mt-6 rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl text-navy">Draft topics</h2><ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-gray"><li>Site use, eligibility and account responsibilities</li><li>Enquiries, proposals and project engagement</li><li>Fees, payment terms and client responsibilities</li><li>Intellectual property, confidentiality and acceptable use</li><li>Third-party services</li><li>Indemnification, liability limits and dispute resolution</li></ul><p className="mt-4 text-xs leading-5 text-gray">The supplied template includes an indemnification clause, but it remains a draft and is not approved for publication or client acceptance.</p></section>
      <p className="mt-6 text-sm leading-7 text-gray">This notice does not establish finalized legal terms or replace a signed client service agreement.</p>
    </section>
  );
}
