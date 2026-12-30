import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import PortfolioPreparation from "@/components/admin/PortfolioPreparation";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function NewPortfolioEntryPage() {
  const { allowed } = await requireAdminAccess("content.manage");
  if (!allowed) redirect("/login?next=/admin/portfolio/new");
  return <AdminShell title="Prepare portfolio entry"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/portfolio" className="text-sm font-semibold text-accent">Back to portfolio</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Public content and evidence</p><h1 className="mt-2 font-serif text-4xl">Prepare portfolio entry</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review classification, public copy, client attribution and search metadata. This is not an approval or publication action.</p></header>
    <PortfolioPreparation/>
  </div></AdminShell>;
}
