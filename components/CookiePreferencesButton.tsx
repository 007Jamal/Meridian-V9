"use client";

export default function CookiePreferencesButton() {
  return <button type="button" onClick={() => window.dispatchEvent(new Event("meridian:open-cookie-preferences"))} className="text-left text-sm text-[#c7d5ec] hover:text-white">Cookie preferences</button>;
}
