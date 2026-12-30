import { loadAccountSettings } from "@/lib/portal-account-data";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import Link from "next/link";

export default async function ProfilePage() {
  const result = await loadAccountSettings();
  if (!result.ok) return <PortalWorkspaceState error title="Profile unavailable" description="We could not load your current account details. Please try again." href="/portal/profile" label="Try again"/>;
  const identity = result.details;
  return <div className="space-y-7">
    <section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Account</p><h1 className="mt-1 font-serif text-4xl text-navy">Profile</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Your Meridian account details and access preferences.</p></section>
    <section className="max-w-2xl rounded-2xl border border-line bg-white p-5 sm:p-7">
      <div className="flex items-center gap-4 border-b border-line pb-6"><div className="grid h-14 w-14 place-items-center rounded-full bg-pale font-semibold text-navy">{(identity?.name || "Client").split(" ").map((part: string) => part[0]).slice(0,2).join("").toUpperCase()}</div><div><p className="font-serif text-2xl text-navy">{identity?.name || "Client"}</p><p className="mt-1 text-xs text-gray">Client account</p></div></div>
      <dl className="grid gap-5 pt-6 sm:grid-cols-2"><div><dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray">Name</dt><dd className="mt-1 text-sm font-medium text-navy">{identity?.name || "Not provided"}</dd></div><div><dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray">Email</dt><dd className="mt-1 break-all text-sm font-medium text-navy">{identity?.email || "Not provided"}</dd></div></dl>
      <div className="mt-7 rounded-xl bg-pale p-4"><p className="text-xs font-semibold text-navy">Account security</p><p className="mt-1 text-xs leading-6 text-gray">Available sign-in methods appear on the sign-in page. Request a password reset if you need to recover password access.</p><Link href="/forgot-password" className="mt-3 inline-flex text-sm font-semibold text-accent">Request a password reset</Link></div>
      <nav aria-label="Account settings" className="mt-6 flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/portal/profile/edit">Prepare profile changes</Link><Link href="/portal/profile/preferences">Notification preferences</Link></nav>
    </section>
    <nav aria-label="Account workspaces" className="flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/portal/organizations">Your organizations</Link><Link href="/portal/enquiries">Your enquiries</Link><Link href="/portal/support">Contact support</Link></nav>
  </div>;
}
