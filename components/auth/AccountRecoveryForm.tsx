"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { authNextCookie } from "@/lib/auth-navigation";

export default function AccountRecoveryForm({ mode, token }: { mode: "forgot" | "reset" | "invite"; token?: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(mode !== "reset");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  useEffect(() => {
    if (mode !== "reset") return;
    let active = true;
    async function check() {
      try {
        const { data: { user }, error: checkError } = await createClient().auth.getUser();
        if (active) { if (user && !checkError) setReady(true); else setError("This reset link is unavailable or has expired. Request a new link below."); }
      } catch { if (active) setError("We couldn't verify your reset link. Please try again."); }
    }
    void check(); return () => { active = false; };
  }, [mode]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setMessage("");
    if (mode === "reset" && password !== confirmation) { setError("The passwords must match."); return; }
    setBusy(true);
    try {
      const supabase = createClient();
      if (mode === "forgot") {
        const callback = new URL("/auth/callback", window.location.origin);
        document.cookie = authNextCookie("/reset-password", window.location.protocol === "https:");
        const { error: resultError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: callback.toString() });
        if (resultError) throw new Error("We couldn't request a reset link. Please try again later.");
        setMessage("If an account exists for this email address, you'll receive a password reset link.");
      } else if (mode === "reset") {
        const { error: resultError } = await supabase.auth.updateUser({ password });
        if (resultError) throw new Error(resultError.message);
        window.location.assign("/auth/complete");
      } else {
        if (!token) throw new Error("The invitation is unavailable.");
        const { error: resultError } = await supabase.auth.verifyOtp({ token_hash: token, type: "invite" });
        if (resultError) throw new Error("The invitation is unavailable or has expired. Ask Meridian for a new invitation.");
        window.location.assign("/auth/complete?next=/reset-password");
      }
    } catch (cause) { setError(cause instanceof Error ? cause.message : "We couldn't complete your request."); }
    finally { setBusy(false); }
  }

  return <form method="post" onSubmit={submit} className="space-y-5">
    {mode === "forgot" && <label className="block text-sm">Email address<input className="input mt-2 min-h-12" type="email" autoComplete="email" value={email} onChange={event => setEmail(event.target.value)} required /></label>}
    {mode === "reset" && ready && <>
      <label className="block text-sm">New password<input className="input mt-2 min-h-12" type="password" autoComplete="new-password" value={password} onChange={event => setPassword(event.target.value)} required /></label>
      <label className="block text-sm">Confirm password<input className="input mt-2 min-h-12" type="password" autoComplete="new-password" value={confirmation} onChange={event => setConfirmation(event.target.value)} required /></label>
    </>}
    {mode === "invite" && <p className="text-sm leading-6 text-gray">Accept this invitation to continue setting up your Meridian account.</p>}
    {ready && <button disabled={busy} className="min-h-12 w-full rounded-xl bg-navy px-5 text-sm font-semibold text-white disabled:opacity-60">{busy ? "Please wait…" : mode === "forgot" ? "Request reset link" : mode === "reset" ? "Save password" : "Accept invitation"}</button>}
    {!ready && !error && <p role="status" className="text-sm text-gray">Checking your reset link…</p>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="text-sm text-green-800">{message}</p>}
    <div className="flex flex-wrap justify-between gap-3 text-xs"><Link href="/login" className="underline underline-offset-4">Back to sign in</Link>{mode === "reset" && <Link href="/forgot-password" className="underline underline-offset-4">Request a new link</Link>}</div>
  </form>;
}
