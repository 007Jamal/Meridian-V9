"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { authNextCookie, safeRedirectPath } from "@/lib/auth-navigation";

export default function LoginForm() {
  const [method, setMethod] = useState<"magic" | "password">("magic");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [googleEnabled, setGoogleEnabled] = useState(false);
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("error");
    if (code === "account_unavailable") setError("Your account is currently unavailable. Please contact Meridian for help.");
    else if (code) setError("We couldn't complete sign-in. Please request a new link or try again.");
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5000);
    async function discoverProviders() {
      const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
      if (!base || !key) return;
      try {
        const response = await fetch(`${base}/auth/v1/settings`, { headers: { apikey: key }, signal: controller.signal });
        if (!response.ok) return;
        const settings = await response.json();
        if (!controller.signal.aborted) setGoogleEnabled(settings.external?.google === true);
      } catch { /* Email sign-in remains available when discovery fails. */ }
      finally { window.clearTimeout(timer); }
    }
    void discoverProviders();
    return () => { controller.abort(); window.clearTimeout(timer); };
  }, []);

  function authUrl(path: string, providerRedirect = false) {
    const url = new URL(path, window.location.origin);
    const next = safeRedirectPath(new URLSearchParams(window.location.search).get("next"));
    if (providerRedirect) document.cookie = authNextCookie(next, window.location.protocol === "https:");
    else if (next) url.searchParams.set("next", next);
    return url.toString();
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setMessage("");
    try {
      const supabase = createClient();
      if (method === "password") {
        const { error: resultError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (resultError) throw new Error("The email or password could not be verified. Please try again.");
        window.location.assign(authUrl("/auth/complete"));
      } else {
        const { error: resultError } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: authUrl("/auth/callback", true) } });
        if (resultError) throw new Error("We couldn't send a sign-in link. Please try again later.");
        setMessage("If this address can receive a sign-in link, you'll find it in your inbox shortly.");
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Sign-in is temporarily unavailable."); }
    finally { setBusy(false); }
  }

  async function google() {
    setBusy(true); setError(""); setMessage("");
    try {
      const { error: resultError } = await createClient().auth.signInWithOAuth({ provider: "google", options: { redirectTo: authUrl("/auth/callback", true) } });
      if (resultError) throw resultError;
    } catch { setError("Google sign-in could not start. Please try again later."); }
    finally { setBusy(false); }
  }

  return <div className="space-y-5">
    <div className="flex gap-2" role="group" aria-label="Sign-in method">
      {(["magic", "password"] as const).map(value => <button key={value} type="button" disabled={busy} aria-pressed={method === value} onClick={() => { setMethod(value); setMessage(""); setError(""); }} className={`min-h-10 rounded-lg border px-4 text-sm ${method === value ? "border-navy bg-navy text-white" : "border-line"}`}>{value === "magic" ? "Email link" : "Password"}</button>)}
    </div>
    <form method="post" onSubmit={submit} className="space-y-4">
      <label className="block text-sm">Email address<input className="input mt-2 min-h-12" type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)} /></label>
      {method === "password" && <label className="block text-sm">Password<input className="input mt-2 min-h-12" type="password" autoComplete="current-password" required value={password} onChange={event => setPassword(event.target.value)} /></label>}
      <button disabled={busy} className="min-h-12 w-full rounded-xl bg-navy px-5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Please wait…" : method === "magic" ? "Send sign-in link" : "Sign in"}</button>
    </form>
    {googleEnabled && <button type="button" disabled={busy} onClick={google} className="min-h-12 w-full rounded-xl border border-line px-5 text-sm font-semibold disabled:opacity-60">Continue with Google</button>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="text-sm text-green-800">{message}</p>}
    <div className="flex flex-wrap justify-between gap-3 text-xs"><Link href="/forgot-password" className="underline underline-offset-4">Forgot your password?</Link><Link href="/contact" className="underline underline-offset-4">Contact Meridian</Link></div>
  </div>;
}
