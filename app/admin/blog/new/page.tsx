import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import BlogPreparation from "@/components/admin/BlogPreparation";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function NewBlogPostPage() {
  const { allowed } = await requireAdminAccess("content.manage");
  if (!allowed) redirect("/login?next=/admin/blog/new");
  return <AdminShell title="Prepare article draft"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/blog" className="text-sm font-semibold text-accent">Back to blog</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Public content and SEO</p><h1 className="mt-2 font-serif text-4xl">Prepare article draft</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Review the public article body, excerpt and canonical URL together. This screen cannot save or publish content.</p></header>
    <BlogPreparation/>
  </div></AdminShell>;
}
