import type { Metadata } from "next";
import { createPageMetadata } from "@/lib/seo";

export const metadata: Metadata = createPageMetadata("/privacy");

export default function PrivacyPage() {
  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <h1 className="mb-6 font-serif text-[38px] text-navy">Privacy Policy</h1>
      <p className="text-gray">
        Full policy content goes here. See the Meridian_Privacy_Terms.docx document for the drafted text to
        paste in.
      </p>
    </section>
  );
}
