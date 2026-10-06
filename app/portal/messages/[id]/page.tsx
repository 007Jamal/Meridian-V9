import Link from "next/link";
import { notFound } from "next/navigation";
import { getPortalConversation } from "@/lib/portal-data";
import MessageComposer from "@/components/portal/MessageComposer";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

export default async function ConversationPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const conversation = await getPortalConversation(id);
  if (!conversation) { notFound(); return null; }

  return <div className="space-y-5">
    <Link href="/portal/messages" className="text-xs font-semibold text-accent hover:underline">Back to messages</Link>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Conversation</p><h1 className="mt-1 font-serif text-3xl text-navy">{conversation.title || conversation.projectTitle || "Meridian conversation"}</h1>{conversation.projectTitle ? <p className="mt-1 text-xs text-gray">Project: {conversation.projectTitle}</p> : null}</div>
        <span className="w-fit rounded-full bg-pale px-3 py-1.5 text-[10px] font-semibold capitalize text-accent">{conversation.status || "open"}</span>
      </div>
    </section>
    <section className="rounded-2xl border border-line bg-white p-4 sm:p-6">
      <div className="space-y-4">
        {conversation.messages.length ? conversation.messages.map((message) => <article key={message.id} className={`max-w-[88%] rounded-2xl p-4 sm:max-w-[75%] ${message.sender_id === conversation.userId ? "ml-auto bg-navy text-white" : "bg-pale text-navy"}`}>
          <p className="whitespace-pre-wrap text-sm leading-6">{message.deleted_at ? "This message was removed." : message.body}</p>
          <p className={`mt-2 text-[10px] ${message.sender_id === conversation.userId ? "text-white/50" : "text-gray"}`}>{formatDate(message.created_at)}{message.edited_at ? " · edited" : ""}</p>
        </article>) : <p className="py-8 text-center text-sm text-gray">No messages in this conversation yet.</p>}
      </div>
      <MessageComposer conversationId={conversation.id} />
    </section>
  </div>;
}
