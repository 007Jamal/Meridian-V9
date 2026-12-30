import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("/privacy", { robots: { index: false, follow: true } });

export default function PrivacyPage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="mb-6 font-serif text-[38px] text-navy">Privacy Policy</h1>
      <p className="text-gray">Our public privacy policy is being prepared and reviewed. The supplied draft is not approved as policy.</p>
      <section className="mt-8 rounded-2xl border border-amber-300 bg-amber-50 p-6"><h2 className="font-semibold text-navy">Publication pending</h2><p className="mt-2 text-sm leading-7 text-gray">The draft still contains placeholders for effective and update dates, the payment provider and privacy contact. It requires review against applicable law before publication.</p></section>
      <section className="mt-6 rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl text-navy">Draft topics</h2><ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-7 text-gray"><li>Information collected through enquiries, accounts, project work and communications</li><li>Purposes, legal bases, payment processing and site use</li><li>Sharing, international transfers, retention and security</li><li>Consent, children’s privacy, marketing and individual rights</li><li>Privacy questions and complaints</li></ul></section>
      <p className="mt-6 text-sm leading-7 text-gray">This notice is not a complete privacy policy and does not describe finalized processing practices.</p>
    </section>
  );
}
