import AccountSettingsPreparation from "@/components/portal/AccountSettingsPreparation";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import { loadAccountPreferences } from "@/lib/portal-account-data";
export default async function PreferencesPage() {
  const result = await loadAccountPreferences();
  return <div className="space-y-7"><header><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Your account</p><h1 className="mt-2 font-serif text-4xl text-navy">Notification preferences</h1><p className="mt-3 text-sm leading-7 text-gray">Prepare how you would like to receive routine updates.</p></header>{result.ok ? <AccountSettingsPreparation kind="preferences" preferences={result.preferences}/> : <PortalWorkspaceState error title="Preferences unavailable" description="We could not load your saved preferences. Please try again; no delivery settings have changed." href="/portal/profile/preferences" label="Try again"/>}</div>;
}
