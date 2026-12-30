import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import TestimonialPreparation from "@/components/admin/TestimonialPreparation";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function NewTestimonialPage() {
  const { allowed } = await requireAdminAccess("content.manage");
  if (!allowed) redirect("/login?next=/admin/testimonials/new");
  return <AdminShell title="Prepare testimonial"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/testimonials" className="text-sm font-semibold text-accent">Back to testimonials</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Public content and consent</p><h1 className="mt-2 font-serif text-4xl">Prepare testimonial</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Prepare public wording for review. Consent must be recorded in its authorized workflow before any publication can happen.</p></header>
    <TestimonialPreparation/>
  </div></AdminShell>;
}
