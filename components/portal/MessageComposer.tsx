"use client";

import { FormEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { preparePortalMessage } from "@/lib/portal-communication-policy";

export default function MessageComposer({ conversationId }: { conversationId: string }) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const pending = useRef(false), router = useRouter();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const prepared = preparePortalMessage(body);
    if (!prepared.ok) { setError(prepared.error); return; }
    pending.current = true;
    setSending(true);
    setError(""); setStatus("");

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Session unavailable");

      const { error: insertError } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: user.id,
        body: prepared.body,
        message_type: "message",
      });
      if (insertError) throw insertError;

      setBody("");
      setStatus("Your message was saved to this conversation. Delivery and read status are not available here.");
      router.refresh();
    } catch {
      setError("We could not confirm that your message was saved. Your draft is still here. Refresh the conversation to check before trying again.");
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} aria-busy={sending} className="mt-6 rounded-2xl border border-line bg-[#fafbfd] p-4">
      <label htmlFor="message-body" className="sr-only">Message Meridian</label>
      <textarea
        id="message-body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={4000}
        rows={4}
        placeholder="Write a message to Meridian…"
        className="w-full resize-y rounded-xl border border-line bg-white px-4 py-3 text-sm leading-6 text-navy outline-none transition placeholder:text-gray focus:border-accent"
        disabled={sending}
      />
      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-6 text-gray">Reply in this conversation. A message does not record a proposal, agreement or delivery approval.</p>
        <button type="submit" disabled={!body.trim() || sending} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-navy px-5 text-xs font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50">
          {sending ? "Sending…" : "Send message"}
        </button>
      </div>
      {error ? <div className="mt-3 space-y-3"><p role="alert" className="text-xs leading-6 text-red-700">{error}</p><button type="button" disabled={sending} onClick={() => router.refresh()} className="rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-navy">Refresh conversation</button></div> : null}
      {status ? <p role="status" className="mt-3 text-xs leading-6 text-navy">{status}</p> : null}
    </form>
  );
}
