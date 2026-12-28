import Link from "next/link";
import { notFound } from "next/navigation";
import { isUuid } from "@/lib/client-commercial-policy";
import { loadClientReferrals } from "@/lib/portal-overview-data";
import { portalDate } from "@/lib/portal-workspace-data";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
export default async function ReferralDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; if (!isUuid(id)) notFound();
  const result = await loadClientReferrals(1, id);
  if (!result.ok) { if (result.status === 404) notFound(); return <PortalWorkspaceState error title="Referral unavailable" description="We could not verify and load this referral record." href={`/portal/referrals/${id}`} label="Try again"/>; }
  const referral = result.rows[0];
  return <div className="space-y-7"><Link href="/portal/referrals" className="text-sm font-semibold text-accent">Back to referrals</Link><header><h1 className="font-serif text-4xl text-navy">Referral commission record</h1><p className="mt-3 text-sm text-gray">{referral.status}</p></header><section className="max-w-3xl rounded-2xl border border-line bg-white p-5 sm:p-7"><h2 className="font-serif text-2xl text-navy">Record details</h2><dl className="mt-5 space-y-4 text-sm"><div><dt className="text-gray">Created</dt><dd className="mt-1 font-semibold text-navy">{portalDate(referral.createdAt)}</dd></div><div><dt className="text-gray">Payout date recorded</dt><dd className="mt-1 font-semibold text-navy">{referral.paidAt ? portalDate(referral.paidAt) : "Not recorded"}</dd></div></dl><p className="mt-6 text-sm leading-7 text-gray">Commission amounts and payout evidence will appear when currency and payout details are connected. A record’s status alone is not confirmation of a transfer.</p><Link href="/portal/support/new" className="mt-5 inline-flex text-sm font-semibold text-accent">Prepare a commission question</Link></section></div>;
}
