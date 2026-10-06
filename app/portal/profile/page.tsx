import { getPortalIdentity } from "@/lib/portal-data";

export default async function ProfilePage() {
  const identity = await getPortalIdentity();
  return <div className="space-y-7">
    <section><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Account</p><h1 className="mt-1 font-serif text-4xl text-navy">Profile</h1><p className="mt-2 max-w-xl text-sm leading-6 text-gray">Your Meridian account details and access preferences.</p></section>
    <section className="max-w-2xl rounded-2xl border border-line bg-white p-5 sm:p-7">
      <div className="flex items-center gap-4 border-b border-line pb-6"><div className="grid h-14 w-14 place-items-center rounded-full bg-pale font-semibold text-navy">{(identity?.name || "Client").split(" ").map((part: string) => part[0]).slice(0,2).join("").toUpperCase()}</div><div><p className="font-serif text-2xl text-navy">{identity?.name || "Client"}</p><p className="mt-1 text-xs text-gray">Client account</p></div></div>
      <dl className="grid gap-5 pt-6 sm:grid-cols-2"><div><dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray">Name</dt><dd className="mt-1 text-sm font-medium text-navy">{identity?.name || "Not provided"}</dd></div><div><dt className="text-[11px] font-semibold uppercase tracking-[0.12em] text-gray">Email</dt><dd className="mt-1 break-all text-sm font-medium text-navy">{identity?.email || "Not provided"}</dd></div></dl>
      <div className="mt-7 rounded-xl bg-pale p-4"><p className="text-xs font-semibold text-navy">Password-free access</p><p className="mt-1 text-[11px] leading-5 text-gray">Meridian uses magic links for sign-in. We never need to store a password for your portal account.</p></div>
    </section>
  </div>;
}
