import Link from "next/link";
import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import TeamProfilePreparation from "@/components/admin/TeamProfilePreparation";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function NewTeamProfilePage() {
  const { allowed } = await requireAdminAccess("content.manage");
  if (!allowed) redirect("/login?next=/admin/team/new");
  return <AdminShell title="Prepare public team profile"><OperationsNav/><div className="space-y-6">
    <Link href="/admin/team" className="text-sm font-semibold text-accent">Back to team</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Public content</p><h1 className="mt-2 font-serif text-4xl">Prepare public team profile</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Prepare the limited fields intended for a public team card. This does not alter internal people or HR records and cannot publish a person's profile.</p></header>
    <TeamProfilePreparation/>
  </div></AdminShell>;
}
