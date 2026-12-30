import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import InquiryReviewPreparation from "@/components/admin/InquiryReviewPreparation";
import StatusBadge from "@/components/portal/StatusBadge";
import { getInquiryAccess, inquiryDate, inquiryDetailColumns } from "@/lib/admin-inquiries";
import { isUuid } from "@/lib/client-commercial-policy";

function Detail({ label, value }: { label: string; value: string | null }) {
  return <div><dt className="text-xs font-semibold text-gray">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm">{value || "Not provided"}</dd></div>;
}

export default async function InquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await getInquiryAccess();
  if (!access.canRead) redirect(`/login?next=${encodeURIComponent(`/admin/inquiries/${id}`)}`);
  if (!isUuid(id)) notFound();
  const result = await access.supabase.from("inquiries").select(inquiryDetailColumns).eq("id", id).maybeSingle();
  if (result.error) return <AdminShell title="Enquiry"><p role="alert" className="rounded-xl bg-white p-6 text-sm">The enquiry could not be loaded. Please try again later.</p></AdminShell>;
  if (!result.data) notFound();
  const row = result.data;
  const proposals = await access.supabase.from("proposals").select("id,title,proposal_number,status").eq("inquiry_id", id).order("created_at", { ascending: false }).limit(10);
  return <AdminShell title="Enquiry">
    <Link href="/admin/inquiries" className="text-sm font-semibold text-accent">Back to enquiries</Link>
    <header className="mt-5 flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Enquiry</p><h1 className="mt-1 break-words font-serif text-4xl">{row.business_name || row.name}</h1><p className="mt-2 text-sm text-gray">Received {inquiryDate(row.created_at)}</p></div><StatusBadge status={String(row.status).replaceAll("_", " ")} /></header>
    <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="space-y-6">
        <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Client request</h2><p className="mt-4 whitespace-pre-wrap break-words text-sm leading-7">{row.message || "No request description was provided."}</p><dl className="mt-6 grid gap-5 border-t border-line pt-5 sm:grid-cols-2"><Detail label="Service" value={row.service_interest} /><Detail label="Budget" value={row.budget_range} /><Detail label="Timeline" value={row.timeline} /><Detail label="Urgency" value={row.project_urgency} /><Detail label="Company size" value={row.company_size} /><Detail label="Technology preferences" value={row.tech_stack} /></dl></section>
        <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Review and next step</h2><dl className="mt-5 space-y-5"><Detail label="Next action" value={row.next_action} /><Detail label="Message for the client" value={row.client_facing_message} /><Detail label="Internal explanation" value={row.internal_explanation} /><Detail label="Reason" value={row.reason_code} /></dl><p className="mt-5 text-xs text-gray">Reviewed: {inquiryDate(row.reviewed_at)}</p></section>
        {access.canManage && <InquiryReviewPreparation />}
        <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Related proposals</h2><p className="mt-2 text-xs text-gray">Up to 10 recent proposals from this enquiry.</p>{proposals.error ? <p role="alert" className="mt-4 text-sm text-red-800">Related proposals could not be loaded.</p> : proposals.data?.length ? <div className="mt-4 divide-y divide-line">{proposals.data.map(proposal => <Link href={`/admin/proposals/${proposal.id}`} key={proposal.id} className="flex flex-wrap justify-between gap-3 py-4"><div><p className="text-sm font-semibold text-accent">{proposal.title}</p><p className="mt-1 break-all text-xs text-gray">{proposal.proposal_number}</p></div><StatusBadge status={String(proposal.status).replaceAll("_", " ")} /></Link>)}</div> : <p className="mt-4 text-sm text-gray">No proposals have been prepared from this enquiry.</p>}</section>
      </div>
      <aside className="space-y-6"><section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Contact</h2><dl className="mt-5 space-y-4"><Detail label="Name" value={row.name} /><Detail label="Email" value={row.email} /><Detail label="Preferred contact" value={row.preferred_contact_method} /></dl><p className="mt-5 text-xs leading-5 text-gray">{row.submitted_by_profile_id ? "Submitted with a linked account." : "Submitted as a guest. An account is separate from this enquiry."}</p></section>
        <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-2xl">Prepare a proposal</h2><p className="mt-3 text-sm leading-6 text-gray">Use this request as a starting point and choose the client account or organization that should receive the proposal.</p>{access.canManage ? <Link href={`/admin/proposals/new?inquiry=${id}`} className="mt-4 inline-flex rounded-lg bg-navy px-4 py-3 text-sm font-semibold text-white">Create proposal draft</Link> : <p className="mt-4 text-sm text-gray">Proposal editing permission is required to create a draft.</p>}</section>
        <section className="rounded-2xl border border-line bg-white p-6"><h2 className="font-serif text-xl">Legacy acknowledgement timestamps</h2><p className="mt-2 text-xs leading-5 text-gray">Older timestamps do not identify an exact legal document version and are not proof of versioned acceptance. The current enquiry acknowledgement is not recorded as legal acceptance.</p><dl className="mt-4 space-y-4"><Detail label="Privacy timestamp (legacy)" value={inquiryDate(row.privacy_accepted_at)} /><Detail label="Terms timestamp (legacy)" value={inquiryDate(row.terms_accepted_at)} /></dl></section>
      </aside>
    </div>
  </AdminShell>;
}
