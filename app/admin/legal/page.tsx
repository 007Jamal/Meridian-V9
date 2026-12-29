import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import LegalReviewPreparation from "@/components/admin/LegalReviewPreparation";
import { requireAdminAccess } from "@/lib/admin-core";

const indemnificationDraft = "You agree to indemnify and hold Meridian Solutions harmless from any claims, damages, or expenses (including reasonable legal fees) arising from your breach of these Terms, misuse of the Site, or infringement of any third-party right through content or assets you provide to us.";

const privacyChecks = [
  { id: "privacy_entity_jurisdiction", area: "privacy" as const, label: "Confirm the operating entity, privacy contact, applicable jurisdictions, effective date and document version." },
  { id: "privacy_data_practices", area: "privacy" as const, label: "Check collection, purpose, lawful basis, retention and rights against the data the application actually processes." },
  { id: "privacy_processors", area: "privacy" as const, label: "Review hosting, email, payment, anti-abuse and AI providers, international transfers and any processor terms." },
  { id: "privacy_cookies", area: "privacy" as const, label: "Align cookie and analytics wording with the scripts that are actually enabled." },
];

const termsChecks = [
  { id: "terms_entity_jurisdiction", area: "terms" as const, label: "Resolve governing country, jurisdiction, effective date, update date and contact email placeholders." },
  { id: "terms_commercial_alignment", area: "terms" as const, label: "Review payment, tax, refund, milestone and project acceptance language against the approved commercial agreement templates." },
  { id: "terms_indemnity_liability", area: "terms" as const, label: "Review the indemnity and liability limits together, including scope, exclusions, caps and applicable law." },
  { id: "terms_indemnity_scope", area: "terms" as const, label: "Have counsel define which third-party claims and losses the indemnity covers, and check how client-provided content, misuse and breach are treated." },
  { id: "terms_indemnity_process", area: "terms" as const, label: "Have counsel review notice, cooperation, defense control, settlement consent and how the clause interacts with Meridian's own acts and liability limits." },
  { id: "terms_acceptance_version", area: "terms" as const, label: "Confirm account acceptance, material-change notice, exact-version recording and withdrawal/re-acceptance behavior." },
];
const legalChecks = [...termsChecks, ...privacyChecks];

export default async function LegalReviewPage() {
  const { allowed } = await requireAdminAccess("settings.manage");
  if (!allowed) redirect("/login?next=/admin/legal");

  return <AdminShell title="Legal document review"><div className="space-y-7">
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Governance</p><h1 className="mt-2 font-serif text-4xl text-navy">Legal document review</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Internal review notes for the supplied Privacy Policy and Terms templates. This page is not legal approval and does not publish terms or record client acceptance.</p></header>
    <section role="status" className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold text-navy">Both documents are unapproved drafts</h2><p className="mt-2 text-sm leading-7 text-gray">The templates identify themselves as material to customize and review with qualified counsel. They are not effective terms. The public Terms and Privacy pages remain draft notices; the enquiry acknowledgement is not legal acceptance.</p></section>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><p className="text-xs font-semibold uppercase tracking-wide text-accent">Terms template · Indemnification · pending legal review</p><blockquote className="mt-4 border-l-4 border-line pl-4 text-sm leading-7 text-navy">{indemnificationDraft}</blockquote><p className="mt-4 text-xs leading-6 text-gray">Source: supplied Meridian Privacy Policy &amp; Terms template, section 14. This is displayed for internal review only and is not presented as an active promise, approved clause or acceptance request.</p></section>
    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl text-navy">Terms review checklist</h2><ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-7 text-gray">{termsChecks.map(item => <li key={item.id}>{item.label}</li>)}</ul></section>
      <section className="rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl text-navy">Privacy review checklist</h2><ul className="mt-4 list-disc space-y-3 pl-5 text-sm leading-7 text-gray">{privacyChecks.map(item => <li key={item.id}>{item.label}</li>)}</ul></section>
    </div>
    <LegalReviewPreparation items={legalChecks} indemnificationDraft={indemnificationDraft} sourceLabel="Supplied Meridian Privacy Policy & Terms template, section 14"/>
    <section className="rounded-2xl border border-line bg-pale p-5"><h2 className="font-semibold text-navy">Acceptance and publishing remain disconnected</h2><p className="mt-2 text-sm leading-7 text-gray">No version has been legally approved, published or accepted. No consent record is written from this page. Publication and exact-version acceptance require approved text, a versioned legal-document source and the matching consent/history contract.</p></section>
  </div></AdminShell>;
}
