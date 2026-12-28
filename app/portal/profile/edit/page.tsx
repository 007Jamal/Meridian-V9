import AccountSettingsPreparation from "@/components/portal/AccountSettingsPreparation";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import { loadAccountSettings } from "@/lib/portal-account-data";
export default async function EditProfilePage() {
  const result = await loadAccountSettings();
  return <div className="space-y-7"><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Your account</p><h1 className="mt-2 font-serif text-4xl text-navy">Prepare profile changes</h1><p className="mt-3 text-sm leading-7 text-gray">Review changes to your name and username.</p></header>{result.ok ? <AccountSettingsPreparation kind="profile" details={result.details}/> : <PortalWorkspaceState error title="Profile unavailable" description="We could not load your current profile. Please try again before preparing changes." href="/portal/profile/edit" label="Try again"/>}</div>;
}
