import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import FaqPreparation from "@/components/admin/FaqPreparation";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function NewFaqPage() {
  const { allowed } = await requireAdminAccess("content.manage");
  if (!allowed) redirect("/login?next=/admin/faqs/new");
  return <AdminShell title="Prepare FAQ draft"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/faqs" className="text-sm font-semibold text-accent">Back to FAQs</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Public content</p><h1 className="mt-2 font-serif text-4xl">Prepare FAQ draft</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Create and review a possible FAQ entry. Saving and publication remain unavailable until the approved content transaction is wired.</p></header>
    <FaqPreparation/>
  </div></AdminShell>;
}
