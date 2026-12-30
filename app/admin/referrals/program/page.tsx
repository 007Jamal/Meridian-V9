import Link from "next/link";
import AdminShell from "@/components/admin/AdminShell";
import ReferralProgramPreparation from "@/components/admin/ReferralProgramPreparation";
import { requireAdminAccess } from "@/lib/admin-core";

export default async function ReferralProgramPage() {
  const access = await requireAdminAccess("finance.manage");
  if (!access.allowed) return <AdminShell title="Referral program"><section className="rounded-2xl border border-line bg-white p-6"><h1 className="font-serif text-3xl">Referral program preparation</h1><p className="mt-3 text-sm text-gray">Finance management permission is required to prepare referral program terms.</p></section></AdminShell>;
  return <AdminShell title="Referral program"><div className="space-y-6"><Link href="/admin/referrals" className="text-sm font-semibold text-accent">Back to referral records</Link><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Finance governance</p><h1 className="mt-2 font-serif text-4xl">Referral program preparation</h1><p className="mt-3 max-w-3xl text-sm leading-7 text-gray">Prepare the missing business terms before referral links, eligibility, commission calculations or payouts can be activated.</p></header><section className="rounded-2xl border border-amber-300 bg-amber-50 p-5"><h2 className="font-semibold">Program currently inactive</h2><p className="mt-2 text-sm leading-7 text-gray">No referral code/link, approved terms, attribution mechanism, reward currency or payout contract has been verified. Existing commission rows are historical records only and do not establish an active program.</p></section><ReferralProgramPreparation/></div></AdminShell>;
}
