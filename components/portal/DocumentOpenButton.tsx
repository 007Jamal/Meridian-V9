"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { ArrowRightIcon } from "./icons";

export default function DocumentOpenButton({ mediaFileId, documentId, download = false }: { mediaFileId?: string | null; documentId: string; download?: boolean }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [fileUrl, setFileUrl] = useState<string | null>(null);

  async function openDocument() {
    setLoading(true);
    setError(false);
    setFileUrl(null);
    try {
      const supabase = createClient();
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();
      const baseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      if (sessionError || !session?.access_token || !baseUrl) throw new Error("Session unavailable");
      const response = await fetch(`${baseUrl}/functions/v1/meridian-file-url`, {
        method: "POST",
        headers: { Authorization: `Bearer ${session.access_token}`, "Content-Type": "application/json" },
        body: JSON.stringify(mediaFileId ? { media_file_id: mediaFileId, download } : { document_id: documentId, download }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error("File unavailable");
      const payload = await response.json();
      const candidate = payload?.download_url || payload?.signed_url;
      if (typeof candidate !== "string") throw new Error("File link unavailable");
      const url = new URL(candidate);
      if (url.protocol !== "https:" || url.username || url.password) throw new Error("Invalid file link");
      setFileUrl(url.href);
      window.open(url.href, "_blank", "noopener,noreferrer");
    } catch { setError(true); }
    finally { setLoading(false); }
  }

  return <div className="space-y-2"><button type="button" onClick={openDocument} disabled={loading} aria-busy={loading} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-line px-3 text-[11px] font-semibold text-navy hover:bg-pale disabled:opacity-50">{error ? "Try again" : loading ? "Opening…" : download ? "Download" : "Open"} {!loading && !error ? <ArrowRightIcon size={13}/> : null}</button>{error && <p role="alert" className="text-xs leading-5 text-red-700">We could not open this file. Please try again or contact Meridian.</p>}{fileUrl && <p className="text-xs leading-5 text-gray">If the file did not open, <a href={fileUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-accent underline">open the file in a new tab</a>.</p>}</div>;
}
