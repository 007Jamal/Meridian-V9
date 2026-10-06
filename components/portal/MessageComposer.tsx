"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function MessageComposer({ conversationId }: { conversationId: string }) {
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = body.trim();
    if (!trimmed || sending) return;
    setSending(true);
    setError("");

    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Your session has expired. Please sign in again.");

      const { error: insertError } = await supabase.from("messages").insert({
        conversation_id: conversationId,
        sender_id: user.id,
        body: trimmed,
        message_type: "message",
      });
      if (insertError) throw insertError;

      setBody("");
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send this message.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-6 rounded-2xl border border-line bg-[#fafbfd] p-4">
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
        <p className="text-[11px] text-gray">Messages are attached to this conversation and visible only to authorized participants.</p>
        <button type="submit" disabled={!body.trim() || sending} className="inline-flex min-h-10 items-center justify-center rounded-xl bg-navy px-5 text-xs font-semibold text-white transition hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50">
          {sending ? "Sending…" : "Send message"}
        </button>
      </div>
      {error ? <p role="alert" className="mt-3 text-xs font-medium text-red-700">{error}</p> : null}
    </form>
  );
}
