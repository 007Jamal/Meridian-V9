"use client";

import { useEffect, useState } from "react";

type Consent = { essential: boolean; analytics: boolean; date: string };

export default function CookieBanner() {
  const [show, setShow] = useState(false);
  const [managing, setManaging] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    try {
      const existing = localStorage.getItem("meridian_cookie_consent");
      if (!existing) {
        const t = setTimeout(() => setShow(true), 800);
        return () => clearTimeout(t);
      }
    } catch {
      // localStorage unavailable, skip
    }
  }, []);

  function saveConsent(value: Consent) {
    try {
      localStorage.setItem("meridian_cookie_consent", JSON.stringify(value));
    } catch {
      // ignore
    }
    setShow(false);
  }

  if (!show) return null;

  return (
    <div className="fixed bottom-5 left-1/2 z-[200] w-[calc(100%-40px)] max-w-[640px] -translate-x-1/2 rounded-2xl border border-line bg-white p-6 shadow-2xl">
      <div className="flex flex-wrap items-center gap-4">
        <p className="flex-1 min-w-[220px] text-sm text-gray">
          We use cookies to run this site and, with your permission, to understand how it is used. Essential
          cookies are always on. <a href="/privacy" className="font-semibold text-accent">Privacy Policy</a>
        </p>
        <div className="flex flex-shrink-0 gap-2">
          <button
            onClick={() => setManaging((v) => !v)}
            className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy hover:border-accent hover:text-accent-dark"
          >
            Manage
          </button>
          <button
            onClick={() => saveConsent({ essential: true, analytics: false, date: new Date().toISOString() })}
            className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-navy hover:border-accent hover:text-accent-dark"
          >
            Decline
          </button>
          <button
            onClick={() => saveConsent({ essential: true, analytics: true, date: new Date().toISOString() })}
            className="rounded-full bg-navy px-4 py-2 text-sm font-semibold text-white hover:bg-accent-dark"
          >
            Accept
          </button>
        </div>
      </div>
      {managing && (
        <div className="mt-4 border-t border-line pt-4">
          <label className="flex items-center justify-between gap-4 py-2 text-sm text-ink">
            <span>Essential cookies (required, always on)</span>
            <input type="checkbox" checked disabled />
          </label>
          <label className="flex items-center justify-between gap-4 py-2 text-sm text-ink">
            <span>Analytics cookies (help us improve the site)</span>
            <input type="checkbox" checked={analytics} onChange={(e) => setAnalytics(e.target.checked)} />
          </label>
          <button
            onClick={() => saveConsent({ essential: true, analytics, date: new Date().toISOString() })}
            className="mt-3 rounded-full bg-navy px-5 py-2 text-sm font-semibold text-white hover:bg-accent-dark"
          >
            Save Preferences
          </button>
        </div>
      )}
    </div>
  );
}
