"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { ArrowRightIcon, LockIcon } from "@/components/portal/icons";
import ThemeControl from "@/components/ThemeControl";
import { safeNextPath } from "@/lib/auth/safe-next";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [linkError, setLinkError] = useState("");

  useEffect(() => {
    const authError = new URLSearchParams(window.location.search).get("error");
    if (authError === "auth_callback") {
      setLinkError("That sign-in link is invalid or has already been used. Please request a new one.");
    } else if (authError === "auth_config") {
      setLinkError("Sign-in is temporarily unavailable. Please try again shortly.");
    }
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError("");

    const safeNext = safeNextPath(new URLSearchParams(window.location.search).get("next"));
    // Carry `next` in a short-lived cookie, NOT in the redirect URL. Supabase matches
    // redirect allow-list entries exactly, and a "?next=" suffix makes the match fail —
    // Supabase then silently falls back to the Site URL, so the magic link lands on the
    // wrong origin and the session is never created.
    document.cookie = `meridian_auth_next=${encodeURIComponent(safeNext)}; path=/; max-age=600; samesite=lax`;
    const supabase = createClient();
    const { error: signInError } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    setLoading(false);
    if (signInError) {
      // Diagnostics: the message only (never the token/link). Visible in the browser console.
      console.warn("[login] signInWithOtp failed:", signInError.message);
      setError("We couldn't send the sign-in link right now. Please try again.");
      return;
    }
    setSubmitted(true);
  }

  return <main className="min-h-screen bg-white"><div className="grid min-h-screen lg:grid-cols-[.95fr_1.05fr]">
    <section className="relative hidden overflow-hidden bg-navy lg:flex lg:flex-col lg:justify-between lg:p-10 xl:p-14"><div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_15%,_rgba(61,111,209,.55),_transparent_32%),linear-gradient(160deg,#142b4f,#0d1d37)]"/><div className="relative"><Link href="/" className="inline-flex items-center gap-2 text-white"><span className="grid h-9 w-9 place-items-center rounded-[11px] bg-white/10"><svg viewBox="0 0 100 100" className="h-6 w-6"><path d="M30 68V32l20 24 20-24v36" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span className="font-serif text-2xl">Meridian</span></Link></div><div className="relative max-w-lg"><p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/45">Client portal</p><h1 className="mt-4 font-serif text-6xl leading-[.94] text-white xl:text-7xl">Your projects.<br/><em className="font-serif font-normal text-[#b9d5fb]">Our focus.</em></h1><p className="mt-7 max-w-md text-sm leading-7 text-white/60">A calm, secure place to follow progress, review documents, message your Meridian team and stay on top of the next step.</p></div><p className="relative text-[10px] uppercase tracking-[0.18em] text-white/35">Strategy / Design / Development / Growth</p></section>
    <section className="relative flex items-center justify-center px-5 py-12 sm:px-8"><div className="absolute right-5 top-5 sm:right-8 sm:top-8"><ThemeControl /></div><div className="w-full max-w-[470px]"><Link href="/" className="mb-12 inline-flex items-center gap-2 text-navy lg:hidden"><span className="grid h-9 w-9 place-items-center rounded-[11px] bg-navy text-white"><svg viewBox="0 0 100 100" className="h-6 w-6"><path d="M30 68V32l20 24 20-24v36" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round"/></svg></span><span className="font-serif text-2xl">Meridian</span></Link><div className="mb-8"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-accent">Secure client access</p><h2 className="mt-3 font-serif text-4xl leading-tight text-navy">Welcome back.</h2><p className="mt-3 max-w-md text-sm leading-6 text-gray">Enter the email connected to your Meridian account. We’ll send you a secure magic link.</p>{linkError && <p role="alert" className="mt-4 rounded-xl border border-[#f5c2c0] bg-[#fdf3f2] px-4 py-3 text-xs font-medium text-[#b42318]">{linkError}</p>}</div>{submitted ? <div className="rounded-2xl border border-[#cfe7da] bg-[#f3fbf6] p-5"><p className="text-sm font-semibold text-[#17663f]">Check your inbox.</p><p className="mt-1 text-xs leading-5 text-[#3c6f55]">If this email belongs to a Meridian client account, a secure sign-in link will be sent there.</p><button onClick={() => setSubmitted(false)} className="mt-4 text-xs font-semibold text-navy underline underline-offset-4">Use another email</button></div> : <form onSubmit={handleSubmit} className="space-y-4"><label className="block"><span className="mb-2 block text-xs font-semibold text-navy">Email address</span><input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required autoComplete="email" placeholder="you@company.com" className="input min-h-12" /></label>{error && <p role="alert" className="text-xs font-medium text-[#b42318]">{error}</p>}<button disabled={loading} type="submit" className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-navy px-5 text-sm font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60">{loading ? "Sending…" : "Send magic link"} {!loading && <ArrowRightIcon size={16}/>}</button></form>}<div className="mt-6 flex items-center gap-2 text-xs text-gray"><LockIcon size={14}/> Password-free access. Your link is unique to your email.</div><p className="mt-10 text-center text-xs text-gray">Need help accessing your account? <Link href="/contact" className="font-semibold text-navy underline underline-offset-4">Contact Meridian</Link></p></div></section>
  </div></main>;
}
