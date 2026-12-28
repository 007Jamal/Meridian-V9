import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import InvitationPreparation from "@/components/admin/InvitationPreparation";
import { operationsAccess } from "@/lib/admin-operations-data";

export default async function InvitationPreparationPage() {
  const access = await operationsAccess("permissions.manage");
  if (!access.allowed || !access.user) return <AdminShell title="Prepare invitation"><OperationsNav/><WorkspaceState title="Permission required" description="Permission management access is required to prepare an account invitation."/></AdminShell>;
  return <AdminShell title="Prepare invitation"><OperationsNav/><div className="mx-auto max-w-3xl space-y-6">
    <Link href="/admin/people" className="text-sm font-semibold text-accent">Back to people</Link>
    <header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Identity and access</p><h1 className="mt-2 font-serif text-4xl text-navy">Prepare an invitation</h1><p className="mt-3 max-w-2xl text-sm leading-7 text-gray">The existing invite-token redemption flow can be reached after an invitation is issued. This page prepares invitation details for review only; issuing tokens and sending email are not connected.</p></header>
    <InvitationPreparation currentEmail={access.user.email ?? null}/>
  </div></AdminShell>;
}
