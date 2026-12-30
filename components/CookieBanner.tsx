"use client";

import { useEffect, useState } from "react";
import { makeCookiePreferences, parseCookiePreferences } from "@/lib/cookie-preferences-policy";

const storageKey = "meridian_cookie_preferences";
const openPreferencesEvent = "meridian:open-cookie-preferences";

export default function CookieBanner() {
  const [show, setShow] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [storageError, setStorageError] = useState("");

  useEffect(() => {
    const read = () => {
      try { return parseCookiePreferences(localStorage.getItem(storageKey)); }
      catch { return null; }
    };
    const existing = read();
    setAnalytics(existing?.analytics ?? false);
    if (!existing) {
      const timer = setTimeout(() => setShow(true), 800);
      return () => clearTimeout(timer);
    }
    return;
  }, []);

  useEffect(() => {
    function open() {
      let existing = null;
      try { existing = parseCookiePreferences(localStorage.getItem(storageKey)); } catch { /* Saving reports its own error. */ }
      setAnalytics(existing?.analytics ?? false);
      setStorageError("");
      setManaging(true);
      setShow(true);
    }
    window.addEventListener(openPreferencesEvent, open);
    return () => window.removeEventListener(openPreferencesEvent, open);
  }, []);

  function savePreferences(nextAnalytics: boolean) {
    try {
      localStorage.setItem(storageKey, JSON.stringify(makeCookiePreferences(nextAnalytics)));
      setStorageError("");
      setAnalytics(nextAnalytics);
      setShow(false);
      setManaging(false);
    } catch {
      setManaging(true);
      setStorageError("Your preference could not be saved in this browser. Cookie settings remain open; check your browser storage settings and try again.");
    }
  }

  if (!show) return null;
  return (
    <aside role="region" aria-label="Cookie preferences" className="fixed bottom-5 left-1/2 z-[200] w-[calc(100%-40px)] max-w-[640px] -translate-x-1/2 rounded-2xl border border-line bg-white p-6 shadow-2xl">
      <div className="flex flex-wrap items-center gap-4">
        <p className="min-w-[220px] flex-1 text-sm leading-6 text-gray">
          Essential storage keeps the site and sign-in working. No analytics provider is currently connected. <a href="/privacy" className="font-semibold text-accent">Privacy Policy draft</a>
        </p>
        <div className="flex flex-shrink-0 flex-wrap gap-2">
          <button type="button" aria-expanded={managing} aria-controls="cookie-preference-controls" onClick={() => { setManaging(value => !value); setStorageError(""); }} className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy hover:border-accent hover:text-accent-dark">{managing ? "Close settings" : "Manage"}</button>
          <button type="button" onClick={() => savePreferences(false)} className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy hover:border-accent hover:text-accent-dark">Decline analytics</button>
          <button type="button" onClick={() => savePreferences(true)} className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dark">Allow analytics</button>
        </div>
      </div>
      {managing && <div id="cookie-preference-controls" className="mt-4 border-t border-line pt-4">
        <label className="flex items-center justify-between gap-4 py-2 text-sm text-ink"><span>Essential storage (required)</span><input type="checkbox" checked disabled aria-label="Essential storage required"/></label>
        <label className="flex items-center justify-between gap-4 py-2 text-sm text-ink"><span>Allow future analytics cookies <span className="mt-1 block text-xs text-gray">Analytics is not active yet; this is a local preference only.</span></span><input type="checkbox" checked={analytics} onChange={event => setAnalytics(event.target.checked)} aria-label="Allow future analytics cookies"/></label>
        <p className="mt-2 text-xs leading-5 text-gray">This setting is stored on this device and is not a signed-in account record or acceptance of a Terms/Privacy document version.</p>
        {storageError && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{storageError}</p>}
        <button type="button" onClick={() => savePreferences(analytics)} className="mt-3 rounded-full bg-navy px-5 py-2 text-sm font-semibold text-white hover:bg-accent-dark">Save preferences</button>
      </div>}
    </aside>
  );
}
