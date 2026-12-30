import { notFound, redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ProposalDraftEditor from "@/components/admin/ProposalDraftEditor";
import { requireAdminAccess } from "@/lib/admin-core";
import { isUuid } from "@/lib/client-commercial-policy";

export default async function NewProposalPage({ searchParams }: { searchParams: Promise<{ inquiry?: string | string[] }> }) {
  const access = await requireAdminAccess("crm.manage");
  if (!access.allowed) redirect("/login?next=/admin/proposals/new");
  const inquiryId = (await searchParams).inquiry;
  let source;
  if (inquiryId !== undefined) {
    if (!isUuid(inquiryId)) notFound();
    const result = await access.supabase.from("inquiries").select("id,name,business_name,service_interest,message").eq("id", inquiryId).maybeSingle();
    if (result.error) return <AdminShell title="New proposal"><p role="alert" className="rounded-xl bg-white p-6 text-sm">The source enquiry could not be loaded. Please try again later.</p></AdminShell>;
    if (!result.data) notFound();
    source = result.data;
  }
  return <AdminShell title="New proposal"><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Commercial</p><h1 className="mt-1 font-serif text-4xl">New proposal</h1><p className="mb-7 mt-2 text-sm text-gray">Prepare and review a private draft before verified persistence is available.</p><ProposalDraftEditor source={source} /></AdminShell>;
}
