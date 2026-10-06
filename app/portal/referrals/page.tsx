import { createClient } from "@/lib/supabase/server";

export default async function ReferralsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data: referrals } = await supabase.from("referral_commissions").select("id,referred_project_id,amount,status,created_at,paid_at").eq("referrer_id", user.id).order("created_at", { ascending: false });
  return <div className="space-y-7"><section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Account</p><h1 className="mt-1 font-serif text-4xl text-navy">Referrals</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Track referral activity and any Meridian commission records attached to your account.</p></section><section className="overflow-hidden rounded-2xl border border-line bg-white"><div className="divide-y divide-line">{referrals?.length ? referrals.map(referral => <div key={referral.id} className="grid gap-2 p-5 sm:grid-cols-[1fr_auto_auto]"><div><p className="text-sm font-semibold text-navy">Referral record</p><p className="mt-1 text-xs text-gray">Created {new Date(referral.created_at).toLocaleDateString("en-NG")}</p></div><p className="text-sm font-semibold">{new Intl.NumberFormat("en-NG", { style: "currency", currency: "NGN" }).format(Number(referral.amount ?? 0))}</p><p className="text-xs font-medium text-gray">{referral.status}</p></div>) : <div className="p-8"><p className="font-serif text-2xl text-navy">No referral records yet.</p><p className="mt-2 text-sm text-gray">Referral payouts remain subject to Meridian's commercial and registration requirements.</p></div>}</div></section></div>;
}
