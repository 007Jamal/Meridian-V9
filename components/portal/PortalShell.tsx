"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import PortalLogo from "./PortalLogo";
import IntentLink from "@/components/IntentLink";
import ThemeControl from "@/components/ThemeControl";
import SignOutButton from "./SignOutButton";
import { BellIcon, CalendarIcon, FileIcon, FolderIcon, GridIcon, MenuIcon, MessageIcon, ReceiptIcon, UserIcon } from "./icons";

const nav = [
  { label: "Dashboard", href: "/portal", icon: GridIcon },
  { label: "Enquiries", href: "/portal/enquiries", icon: FileIcon },
  { label: "Organizations", href: "/portal/organizations", icon: UserIcon },
  { label: "Projects", href: "/portal/projects", icon: FolderIcon },
  { label: "Proposals", href: "/portal/proposals", icon: FileIcon },
  { label: "Agreements", href: "/portal/agreements", icon: FileIcon },
  { label: "Invoices", href: "/portal/invoices", icon: ReceiptIcon },
  { label: "Payments", href: "/portal/payments", icon: ReceiptIcon },
  { label: "Messages", href: "/portal/messages", icon: MessageIcon },
  { label: "Support", href: "/portal/support", icon: MessageIcon },
  { label: "Assistant", href: "/portal/assistant", icon: MessageIcon },
  { label: "Meetings", href: "/portal/meetings", icon: CalendarIcon },
  { label: "Bookings", href: "/portal/bookings", icon: CalendarIcon },
  { label: "Documents", href: "/portal/documents", icon: FileIcon },
  { label: "Referrals", href: "/portal/referrals", icon: FolderIcon },
  { label: "Notifications", href: "/portal/notifications", icon: BellIcon },
  { label: "Profile", href: "/portal/profile", icon: UserIcon },
];

function isActive(pathname: string, href: string) {
  if (href === "/portal") return pathname === "/portal";
  return pathname === href || pathname.startsWith(href + "/");
}

type UnreadCount = number | "unavailable" | null;
const UnreadCountContext = createContext<UnreadCount>(null);

export function PortalUnreadSummary() {
  const count = useContext(UnreadCountContext);
  return <p className="mb-4 text-xs text-gray">Unread notifications: {count === null ? "Loading" : count === "unavailable" ? "Unavailable" : count}</p>;
}

export default function PortalShell({ children, name }: { children: React.ReactNode; name?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState<UnreadCount>(null);
  const unreadBadge = typeof unreadNotifications === "number" && unreadNotifications > 0
    ? unreadNotifications > 9 ? "9+" : unreadNotifications
    : null;
  const toggle=useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void fetch("/api/portal/unread-count", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) return "unavailable" as const;
        const body: unknown = await response.json();
        if (!body || typeof body !== "object" || !Number.isSafeInteger((body as { count?: unknown }).count) || (body as { count: number }).count < 0) return "unavailable" as const;
        return (body as { count: number }).count;
      })
      .then(count => { if (active) setUnreadNotifications(count); })
      .catch(() => { if (active) setUnreadNotifications("unavailable"); });
    return () => { active = false; controller.abort(); };
  }, [pathname]);
  useEffect(()=>{
    if(!open)return;
    const close=(event:KeyboardEvent)=>{if(event.key==="Escape"){setOpen(false);toggle.current?.focus();}};
    document.addEventListener("keydown",close);return()=>document.removeEventListener("keydown",close);
  },[open]);

  return (
    <UnreadCountContext.Provider value={unreadNotifications}>
    <div className="portal-root min-h-screen bg-[#f7f9fc] text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[250px] flex-col bg-navy text-white lg:flex">
        <div className="px-6 pb-5 pt-6"><PortalLogo /></div>
        <div className="mx-5 mb-5 border-t border-white/10" />
        <div className="min-h-0 flex-1 overflow-y-auto px-4">
          <p className="px-3 pb-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">Client portal</p>
          <nav aria-label="Portal navigation" className="space-y-1">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = isActive(pathname, item.href);
              return (
                <IntentLink key={item.href} href={item.href} aria-current={active?"page":undefined} onClick={() => setOpen(false)} className={`group flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm transition ${active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}>
                  <Icon size={17} />
                  <span className="flex-1">{item.label}</span>
                  {item.label === "Notifications" && unreadBadge !== null ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold text-white">{unreadBadge}</span> : null}
                </IntentLink>
              );
            })}
          </nav>
        </div>
        <div className="mt-auto shrink-0 p-5">
          <div className="rounded-2xl border border-white/10 bg-white/[0.045] p-3">
            <p className="text-xs font-medium text-white">Need help?</p>
            <p className="mt-1 text-[11px] leading-5 text-white/50">Message your Meridian team from any project.</p>
            <Link href="/portal/support" className="mt-3 inline-flex text-xs font-semibold text-white underline underline-offset-4">Open support</Link>
          </div>
          <div className="mt-5 flex items-center gap-3 border-t border-white/10 pt-4">
            <div className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-xs font-semibold">{(name || "Client").split(" ").map((part) => part[0]).slice(0,2).join("").toUpperCase()}</div>
            <div className="min-w-0">
              <p className="truncate text-xs font-medium">{name || "Client"}</p>
              <p className="text-[10px] text-white/45">Client account</p>
              <SignOutButton />
            </div>
          </div>
        </div>
      </aside>

      {open ? <button aria-label="Close navigation" className="fixed inset-0 z-30 bg-navy/35 lg:hidden" onClick={() => setOpen(false)} /> : null}
      <aside id="portal-mobile-nav" inert={!open} className={`fixed inset-y-0 left-0 z-40 flex w-[min(84vw,300px)] flex-col bg-navy text-white shadow-2xl transition-transform lg:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-6 pb-5 pt-6"><PortalLogo /><button onClick={() => setOpen(false)} className="rounded-lg p-2 text-white/60 hover:bg-white/10 hover:text-white" aria-label="Close navigation"><MenuIcon size={20} /></button></div>
        <div className="mx-5 mb-5 border-t border-white/10" />
        <nav aria-label="Mobile portal navigation" className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4">
          {nav.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return <IntentLink key={item.href} href={item.href} aria-current={active?"page":undefined} onClick={() => setOpen(false)} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm ${active ? "bg-white/10 text-white" : "text-white/60 hover:bg-white/5 hover:text-white"}`}><Icon size={17}/><span className="flex-1">{item.label}</span>{item.label === "Notifications" && unreadBadge !== null ? <span className="grid h-5 min-w-5 place-items-center rounded-full bg-accent px-1 text-[10px] font-semibold">{unreadBadge}</span> : null}</IntentLink>;
          })}
        </nav>
        <div className="shrink-0 border-t border-white/10 px-6 py-4"><p className="mb-2 truncate text-xs text-white/60">{name||"Client"}</p><SignOutButton/></div>
      </aside>

      <div className="lg:pl-[250px]">
        <header className="sticky top-0 z-20 border-b border-line/80 bg-white/90 backdrop-blur">
          <div className="flex h-[70px] items-center gap-3 px-4 sm:px-6 lg:px-8">
            <button ref={toggle} onClick={() => setOpen(true)} className="rounded-xl border border-line p-2 text-navy lg:hidden" aria-label="Open navigation" aria-expanded={open} aria-controls="portal-mobile-nav"><MenuIcon size={20}/></button>
            <div className="min-w-0 flex-1">
              <p className="text-[10px] text-gray sm:text-xs">Client portal</p>
              <p className="truncate font-serif text-base leading-tight text-navy sm:text-xl">Your projects. Our focus.</p>
            </div>
            <div className="ml-auto flex items-center gap-2">
              <Link href="/portal/support" className="hidden rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-navy hover:bg-pale md:inline-flex">Help & support</Link>
              <Link href="/portal/notifications" aria-label="Notifications" className="relative rounded-xl border border-line p-2.5 text-gray hover:bg-pale"><BellIcon size={18}/>{unreadBadge !== null ? <span aria-label={`${unreadNotifications} unread notifications`} className="absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">{unreadBadge}</span> : null}</Link>
              <ThemeControl compact />
              <div className="hidden h-9 w-9 place-items-center rounded-full bg-pale text-xs font-semibold text-navy sm:grid">{(name || "Client").split(" ").map((part) => part[0]).slice(0,2).join("").toUpperCase()}</div>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">{children}</main>
      </div>
    </div>
    </UnreadCountContext.Provider>
  );
}
