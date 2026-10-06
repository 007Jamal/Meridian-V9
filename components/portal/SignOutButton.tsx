"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function SignOutButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function signOut() {
    setLoading(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
    router.refresh();
  }

  return <button type="button" onClick={signOut} disabled={loading} className="mt-3 text-[10px] font-semibold text-white/50 hover:text-white disabled:opacity-50">{loading ? "Signing out…" : "Sign out"}</button>;
}
