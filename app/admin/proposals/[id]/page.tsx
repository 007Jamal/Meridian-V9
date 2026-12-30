import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import ProposalDraftEditor, { type ProposalDraft } from "@/components/admin/ProposalDraftEditor";
import ProposalChangePreparation from "@/components/admin/ProposalChangePreparation";
import { getProposalAccess } from "@/lib/admin-proposals";
import { isUuid } from "@/lib/client-commercial-policy";

export default async function ProposalPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const access = await getProposalAccess();
  if (!access.canRead) redirect(`/login?next=${encodeURIComponent(`/admin/proposals/${id}`)}`);
  if (!isUuid(id)) notFound();
  const result = await access.supabase.from("proposals").select("id,proposal_number,title,summary,scope,deliverables,exclusions,total_amount::text,currency,expires_at,updated_at,status,issued_at,client_id,organization_id,inquiry_id").eq("id", id).maybeSingle();
  if (result.error) return <AdminShell title="Proposal"><p role="alert" className="rounded-xl border border-line bg-white p-6 text-sm">The proposal could not be loaded. Please try again later.</p></AdminShell>;
  if (!result.data) notFound();
  const row = result.data as unknown as ProposalDraft & { client_id: string | null; organization_id: string | null; inquiry_id: string | null };
  const owner = row.organization_id
    ? await access.supabase.from("client_organizations").select("name").eq("id", row.organization_id).maybeSingle()
    : await access.supabase.from("profiles").select("full_name").eq("id", row.client_id).maybeSingle();
  const ownerLabel = owner.data && ("name" in owner.data ? owner.data.name : "full_name" in owner.data ? owner.data.full_name : null);
  return <AdminShell title="Proposal"><p className="break-all text-xs font-semibold uppercase tracking-[0.12em] text-accent">{row.proposal_number}</p><h1 className="mt-2 font-serif text-4xl">{row.title}</h1><p className="mb-4 mt-2 text-sm capitalize text-gray">{row.status.replaceAll("_", " ")}</p><div className="mb-5 flex flex-wrap gap-5 text-sm font-semibold text-accent">{isUuid(row.inquiry_id) && <Link href={`/admin/inquiries/${row.inquiry_id}`}>View source enquiry</Link>}{access.canManage&&<Link href={`/admin/agreements/new?proposal=${row.id}`}>Prepare agreement setup</Link>}</div><div className="space-y-6"><ProposalDraftEditor initial={row} ownerLabel={typeof ownerLabel === "string" ? ownerLabel : "Recipient unavailable"} editable={access.canManage && row.status === "draft" && !row.issued_at} />{access.canManage && row.status === "changes_requested" && row.issued_at && <ProposalChangePreparation proposalNumber={row.proposal_number}/>}</div></AdminShell>;
}
