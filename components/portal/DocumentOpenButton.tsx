"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ArrowRightIcon } from "./icons";

export default function DocumentOpenButton({ mediaFileId, documentId, download = false }: { mediaFileId?: string | null; documentId: string; download?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  async function openDocument() {
    setLoading(true);
    setError(false);
    const supabase = createClient();
    const { data: { session } } = await supabase.auth.getSession();
    const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!session?.access_token || !baseUrl) {
      setError(true);
      setLoading(false);
      return;
    }

    const response = await fetch(`${baseUrl}/functions/v1/meridian-file-url`, {
      method: "POST",
      headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
      body: JSON.stringify(mediaFileId ? { media_file_id: mediaFileId, download } : { document_id: documentId, download }),
    });

    if (!response.ok) {
      setError(true);
      setLoading(false);
      return;
    }

    const payload = await response.json();
    const url = payload.download_url || payload.signed_url;
    if (url) window.open(url, "_blank", "noopener,noreferrer");
    else setError(true);
    setLoading(false);
  }

  return <button type="button" onClick={openDocument} disabled={loading} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line px-3 text-[11px] font-semibold text-navy hover:bg-pale disabled:opacity-50">{error ? "Try again" : loading ? "Opening…" : download ? "Download" : "Open"} {!loading && !error ? <ArrowRightIcon size={13}/> : null}</button>;
}
