import Link from "next/link";
import { getPortalConversations } from "@/lib/portal-data";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(value));
}

export default async function MessagesPage() {
  const conversations = await getPortalConversations();
  return <div className="space-y-7">
    <section>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Communication</p>
      <h1 className="mt-1 font-serif text-4xl text-navy">Messages</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-gray">Keep project conversations, questions and updates in one Meridian workspace.</p>
    </section>
    <section className="overflow-hidden rounded-2xl border border-line bg-white">
      {conversations.length ? <div className="divide-y divide-line">{conversations.map((conversation) => <Link key={conversation.id} href={`/portal/messages/${conversation.id}`} className="block p-5 transition hover:bg-pale/40 sm:p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2"><h2 className="truncate text-sm font-semibold text-navy">{conversation.title || conversation.projectTitle || "Meridian conversation"}</h2><span className="rounded-full bg-pale px-2 py-1 text-[10px] font-semibold capitalize text-accent">{conversation.status || "open"}</span></div>
            {conversation.projectTitle ? <p className="mt-1 text-[11px] text-gray">Project: {conversation.projectTitle}</p> : null}
            <p className="mt-3 line-clamp-2 text-sm leading-6 text-gray">{conversation.latestMessage}</p>
          </div>
          <time className="shrink-0 text-[10px] text-gray">{formatDate(conversation.latestMessageAt)}</time>
        </div>
      </Link>)}</div> : <div className="p-8 sm:p-10"><h2 className="font-serif text-2xl text-navy">No conversations yet.</h2><p className="mt-2 max-w-lg text-sm leading-6 text-gray">Project conversations will appear here once your Meridian team opens one for your account.</p><Link href="/portal/projects" className="mt-5 inline-flex rounded-xl bg-navy px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1d3961]">View projects</Link></div>}
    </section>
  </div>;
}
