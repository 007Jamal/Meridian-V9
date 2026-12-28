import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import ServicePreparation from "@/components/admin/ServicePreparation";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function NewServicePage() {
  const { allowed } = await requireAdminAccess("content.manage");
  if (!allowed) redirect("/login?next=/admin/services/new");
  return <AdminShell title="Prepare service draft"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/services" className="text-sm font-semibold text-accent">Back to services</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Public content</p><h1 className="mt-2 font-serif text-4xl">Prepare service draft</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review service copy, URL and enquiry mapping together. Saving and publication stay unavailable until the existing content and public rendering contracts are reconciled.</p></header>
    <ServicePreparation/>
  </div></AdminShell>;
}
