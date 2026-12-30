import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import StatusBadge from "@/components/portal/StatusBadge";
import { getProposalAccess, proposalPage } from "@/lib/admin-proposals";

export default async function ProposalsPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const access = await getProposalAccess();
  if (!access.canRead) redirect("/login?next=/admin/proposals");
  const page = proposalPage((await searchParams).page);
  const offset = (page - 1) * 25;
  const result = await access.supabase.from("proposals").select("id,proposal_number,title,status,updated_at").order("created_at", { ascending: false }).order("id", { ascending: false }).range(offset, offset + 25);
  const rows = (result.data ?? []).slice(0, 25);
  return <AdminShell title="Proposals"><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Commercial</p><h1 className="mt-1 font-serif text-4xl">Proposals</h1><p className="mt-2 text-sm text-gray">Prepare client scope, deliverables and commercial terms.</p></div>{access.canManage && <Link href="/admin/proposals/new" className="rounded-lg bg-navy px-4 py-3 text-sm font-semibold text-white">New proposal</Link>}</div>
    <section className="mt-7 divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{result.error ? <p role="alert" className="p-6 text-sm text-red-800">Proposals could not be loaded. Please try again later.</p> : rows.length ? rows.map(row => <Link key={row.id} href={`/admin/proposals/${row.id}`} className="flex flex-wrap items-center justify-between gap-4 p-5 hover:bg-pale"><div><p className="text-sm font-semibold">{row.title}</p><p className="mt-1 break-all text-xs text-gray">{row.proposal_number}</p></div><StatusBadge status={row.status.replaceAll("_", " ")} /></Link>) : <p className="p-6 text-sm text-gray">{page > 1 ? "No more proposals on this page." : "No proposals yet. Create a draft to prepare your first client proposal."}</p>}</section>
    {!result.error && <nav aria-label="Proposal pages" className="mt-5 flex items-center gap-5 text-sm"><span>Page {page}</span>{page > 1 && <Link className="font-semibold text-accent" href={`/admin/proposals?page=${page - 1}`}>Previous</Link>}{(result.data?.length ?? 0) > 25 && page < 10000 && <Link className="font-semibold text-accent" href={`/admin/proposals?page=${page + 1}`}>Next</Link>}</nav>}
  </AdminShell>;
}
