"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    // Full-document navigation (not router.replace) so the proxy re-evaluates the
    // cleared auth cookies before the next server render. Soft navigation can race
    // cookie clearing and leave a stale server session read.
    window.location.assign("/login");
  }

  return <button type="button" onClick={signOut} disabled={loading} className="mt-3 text-[10px] font-semibold text-white/50 hover:text-white disabled:opacity-50">{loading ? "Signing out…" : "Sign out"}</button>;
}
