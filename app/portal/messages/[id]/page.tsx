import Link from "next/link";
import { notFound } from "next/navigation";
import { loadClientThread } from "@/lib/portal-communication-data";
import { portalPage } from "@/lib/portal-workspace-policy";
import { isUuid } from "@/lib/client-commercial-policy";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
import MessageComposer from "@/components/portal/MessageComposer";

function formatDate(value: string | null) {
  return value && Number.isFinite(Date.parse(value)) ? `${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(value))} UTC` : "Time not recorded";
}

export default async function ConversationPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ page?: string | string[] }> }) {
  const { id } = await params; if (!isUuid(id)) notFound();
  const page = portalPage((await searchParams).page), result = await loadClientThread(id, page);
  if (!result.ok) { if (result.status === 404) notFound(); return <PortalWorkspaceState error title="Conversation unavailable" description="We could not verify and load this conversation and its messages. Please try again." href={`/portal/messages/${id}?page=${page}`} label="Try again"/>; }
  const { conversation, messages, hasMore } = result;

  return <div className="space-y-5">
    <Link href="/portal/messages" className="text-xs font-semibold text-accent hover:underline">Back to messages</Link>
    <section className="rounded-2xl border border-line bg-white p-5 sm:p-7">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{conversation.kind} conversation</p><h1 className="mt-1 break-words font-serif text-3xl text-navy">{conversation.title}</h1>{conversation.projectId && <Link href={`/portal/projects/${conversation.projectId}`} className="mt-3 inline-flex text-sm font-semibold text-accent">View related project</Link>}</div>
        <span className="w-fit rounded-full bg-pale px-3 py-1.5 text-xs font-semibold text-navy">{conversation.status}</span>
      </div>
    </section>
    <section className="rounded-2xl border border-line bg-white p-4 sm:p-6">
      <h2 className="font-serif text-2xl text-navy">{page === 1 ? "Latest messages" : "Earlier messages"}</h2><p className="mb-5 mt-2 text-xs leading-6 text-gray">Messages on each page appear from oldest to newest. Delivery and read receipts are not shown here.</p>
      <div aria-label="Conversation messages" role="region" className="space-y-4">
        {messages.length ? messages.map(message => <article key={message.id} className={`max-w-[94%] rounded-2xl p-4 sm:max-w-[80%] ${message.own ? "ml-auto bg-navy text-white" : "bg-pale text-navy"}`}>
          <p className="mb-2 text-xs font-semibold">{message.own ? "You" : "Participant"}</p><p className="whitespace-pre-wrap break-words text-sm leading-6">{message.body}</p>
          <p className={`mt-2 text-[10px] ${message.own ? "text-white/70" : "text-gray"}`}>{formatDate(message.createdAt)}{message.edited ? " · edited" : ""}</p>
        </article>) : <p className="py-8 text-center text-sm text-gray">No messages in this conversation yet.</p>}
      </div>
      <nav aria-label="Message history pages" className="mt-6 flex items-center justify-between gap-3 border-t border-line pt-5 text-sm font-semibold text-accent">{page > 1 ? <Link href={`/portal/messages/${id}?page=${page - 1}`} scroll={false}>Newer messages</Link> : <span/>}<span className="font-normal text-navy">Page {page}</span>{hasMore ? <Link href={`/portal/messages/${id}?page=${page + 1}`} scroll={false}>Older messages</Link> : <span/>}</nav>
      {page > 1 ? <p className="mt-5 text-sm text-gray"><Link href={`/portal/messages/${id}`} className="font-semibold text-accent">Return to latest messages</Link> before replying.</p> : conversation.canReply ? <MessageComposer conversationId={conversation.id}/> : <p className="mt-6 rounded-xl bg-pale p-4 text-sm leading-7 text-navy">Replies are not available for this conversation. You can <Link href="/portal/support/new" className="font-semibold text-accent underline">prepare a support request</Link> if you need help.</p>}
    </section>
  </div>;
}
