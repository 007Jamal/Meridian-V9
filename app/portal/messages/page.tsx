import Link from "next/link";
import { loadClientConversations } from "@/lib/portal-communication-data";
import { portalDate } from "@/lib/portal-workspace-data";
import { portalPage } from "@/lib/portal-workspace-policy";
import PortalPagination from "@/components/portal/PortalPagination";
import PortalWorkspaceState from "@/components/portal/PortalWorkspaceState";
export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ page?: string | string[] }> }) {
  const page = portalPage((await searchParams).page), result = await loadClientConversations(page);
  return <div className="space-y-7">
    <section>
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Communication</p>
      <h1 className="mt-1 font-serif text-4xl text-navy">Messages</h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-gray">Keep project conversations, questions and updates in one Meridian workspace.</p>
    </section>
    {!result.ok ? <PortalWorkspaceState error title="Conversations unavailable" description="We could not verify your conversation access. Please try again." href={`/portal/messages?page=${page}`} label="Try again"/> : <>
      {result.rows.length ? <section aria-label="Your conversations" className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-white">{result.rows.map(conversation => <Link key={conversation.id} href={`/portal/messages/${conversation.id}`} className="flex flex-col gap-3 p-5 hover:bg-pale sm:flex-row sm:items-start sm:justify-between sm:p-6"><div className="min-w-0"><h2 className="break-words text-sm font-semibold text-navy">{conversation.title}</h2><p className="mt-2 text-xs text-gray">{conversation.kind} conversation · Updated {portalDate(conversation.updatedAt)}</p></div><span className="w-fit shrink-0 rounded-full bg-pale px-3 py-1.5 text-xs font-semibold text-navy">{conversation.status}</span></Link>)}</section> : <PortalWorkspaceState title="No conversations on this page" description="Project and support conversations appear here when you are an active participant. Prepare a support request if you need help."/>}
      <PortalPagination page={page} hasMore={result.hasMore} base="/portal/messages" label="Conversation pages"/>
    </>}
    <nav aria-label="Communication workspaces" className="flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/portal/support">Support requests</Link><Link href="/portal/support/new">Prepare a support request</Link><Link href="/portal/notifications">Account notifications</Link></nav>
  </div>;
}
