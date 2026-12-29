"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import PortalLogo from "./PortalLogo";
import IntentLink from "@/components/IntentLink";
import ThemeControl from "@/components/ThemeControl";
import SignOutButton from "./SignOutButton";
import { BellIcon, CalendarIcon, FileIcon, FolderIcon, GridIcon, MenuIcon, MessageIcon, ReceiptIcon, UserIcon } from "./icons";

const navGroups = [
  { label: "Overview", items: [{ label: "Dashboard", href: "/portal", icon: GridIcon }] },
  { label: "Your work", items: [
    { label: "Projects", href: "/portal/projects", icon: FolderIcon },
    { label: "Enquiries", href: "/portal/enquiries", icon: FileIcon },
    { label: "Organizations", href: "/portal/organizations", icon: UserIcon },
    { label: "Meetings", href: "/portal/meetings", icon: CalendarIcon },
    { label: "Bookings", href: "/portal/bookings", icon: CalendarIcon },
  ] },
  { label: "Plans & billing", items: [
    { label: "Proposals", href: "/portal/proposals", icon: FileIcon },
    { label: "Agreements", href: "/portal/agreements", icon: FileIcon },
    { label: "Invoices", href: "/portal/invoices", icon: ReceiptIcon },
    { label: "Payments", href: "/portal/payments", icon: ReceiptIcon },
  ] },
  { label: "Stay connected", items: [
    { label: "Messages", href: "/portal/messages", icon: MessageIcon },
    { label: "Support", href: "/portal/support", icon: MessageIcon },
    { label: "Assistant", href: "/portal/assistant", icon: MessageIcon },
    { label: "Notifications", href: "/portal/notifications", icon: BellIcon },
  ] },
  { label: "Account", items: [
    { label: "Documents", href: "/portal/documents", icon: FileIcon },
    { label: "Referrals", href: "/portal/referrals", icon: FolderIcon },
    { label: "Profile", href: "/portal/profile", icon: UserIcon },
  ] },
];

const allNav = navGroups.flatMap((group) => group.items);

function isActive(pathname: string, href: string) {
  if (href === "/portal") return pathname === "/portal";
  return pathname === href || pathname.startsWith(href + "/");
}

function initials(name?: string) {
  return (name || "Client").trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join("").toUpperCase();
}

export default function PortalShell({ children, name }: { children: React.ReactNode; name?: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState<number | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const activeTitle = allNav.find((item) => isActive(pathname, item.href))?.label ?? "Workspace";

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    void fetch("/api/portal/unread-count", { cache: "no-store", signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) return null;
        const body: unknown = await response.json();
        if (!body || typeof body !== "object" || !Number.isSafeInteger((body as { count?: unknown }).count) || (body as { count: number }).count < 0) return null;
        return (body as { count: number }).count;
      })
      .then((count) => { if (active && count !== null) setUnreadNotifications(count); })
      .catch(() => {});
    return () => { active = false; controller.abort(); };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") { setOpen(false); toggle.current?.focus(); }
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, [open]);

  function navContent(onNavigate?: () => void) {
    return navGroups.map((group) => (
      <section key={group.label} className="portal-nav-group">
        <h2 className="portal-nav-label">{group.label}</h2>
        <div className="space-y-1">
          {group.items.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <IntentLink key={item.href} href={item.href} aria-current={active ? "page" : undefined} onClick={onNavigate} className={`portal-nav-link ${active ? "is-active" : ""}`}>
                <Icon size={17} />
                <span className="min-w-0 flex-1">{item.label}</span>
                {item.label === "Notifications" && unreadNotifications !== null && unreadNotifications > 0 ? <span className="portal-nav-count">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span> : null}
              </IntentLink>
            );
          })}
        </div>
      </section>
    ));
  }

  return (
    <div className="portal-root portal-shell min-h-screen bg-[#f7f9fc] text-ink">
      <aside className="portal-sidebar fixed inset-y-0 left-0 z-40 hidden w-[268px] flex-col text-white lg:flex">
        <div className="px-6 pb-5 pt-6"><PortalLogo /><p className="portal-sidebar-caption mt-5 pl-[43px] text-[9px] font-semibold uppercase tracking-[.22em]">Client workspace</p></div>
        <div className="portal-sidebar-rule mx-5 mb-3 border-t" />
        <nav aria-label="Portal navigation" className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">{navContent()}</nav>
        <div className="mt-auto shrink-0 px-4 pb-4">
          <div className="portal-help-card rounded-[18px] border p-4">
            <p className="text-xs font-semibold text-white">A person is here to help.</p>
            <p className="mt-1.5 text-[11px] leading-5 text-white/55">Reach your Meridian team whenever you need a hand.</p>
            <Link href="/portal/support" className="mt-3 inline-flex items-center gap-2 text-[11px] font-semibold text-white">Open support <span aria-hidden="true">→</span></Link>
          </div>
          <div className="portal-account-row mt-4 flex items-center gap-3 border-t px-1 pt-4">
            <div className="portal-avatar grid h-9 w-9 shrink-0 place-items-center rounded-full text-[11px] font-semibold">{initials(name)}</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">{name || "Client"}</p><p className="mt-0.5 text-[10px] text-white/45">Client account</p><SignOutButton /></div>
          </div>
        </div>
      </aside>

      {open ? <button aria-label="Close navigation" className="portal-scrim fixed inset-0 z-30 lg:hidden" onClick={() => setOpen(false)} /> : null}
      <aside id="portal-mobile-nav" inert={!open} className={`portal-sidebar portal-mobile-sidebar fixed inset-y-0 left-0 z-40 flex w-[min(86vw,320px)] flex-col text-white shadow-2xl transition-transform duration-200 lg:hidden ${open ? "translate-x-0" : "-translate-x-full"}`}>
        <div className="flex items-center justify-between px-6 pb-5 pt-6"><PortalLogo /><button onClick={() => { setOpen(false); toggle.current?.focus(); }} className="rounded-full p-2 text-white/65 hover:bg-white/10 hover:text-white" aria-label="Close navigation"><MenuIcon size={20} /></button></div>
        <div className="portal-sidebar-rule mx-5 mb-3 border-t" />
        <nav aria-label="Mobile portal navigation" className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 pb-4">{navContent(() => setOpen(false))}</nav>
        <div className="portal-account-row shrink-0 border-t px-6 py-4"><p className="truncate text-xs text-white/70">{name || "Client"}</p><SignOutButton /></div>
      </aside>

      <div className="lg:pl-[268px]">
        <header className="portal-topbar sticky top-0 z-20 border-b backdrop-blur-xl">
          <div className="flex h-[68px] items-center gap-3 px-4 sm:h-[74px] sm:px-6 lg:px-9">
            <button ref={toggle} onClick={() => setOpen(true)} className="portal-menu-button rounded-full border p-2.5 lg:hidden" aria-label="Open navigation" aria-expanded={open} aria-controls="portal-mobile-nav"><MenuIcon size={19} /></button>
            <div className="min-w-0 flex-1"><p className="portal-kicker text-[9px] font-semibold uppercase tracking-[.18em]">Meridian workspace</p><p className="portal-page-title mt-0.5 truncate font-serif text-lg leading-tight sm:text-[22px]">{activeTitle}</p></div>
            <div className="ml-auto flex items-center gap-2">
              <Link href="/portal/support" className="portal-help-button hidden min-h-9 items-center gap-2 rounded-full border px-3.5 text-[11px] font-semibold md:inline-flex">Need help?</Link>
              <Link href="/portal/notifications" aria-label="Notifications" className="portal-icon-button relative rounded-full border p-2.5"><BellIcon size={17} />{unreadNotifications !== null && unreadNotifications > 0 ? <span aria-label={`${unreadNotifications} unread notifications`} className="absolute -right-0.5 -top-0.5 grid h-4 min-w-4 place-items-center rounded-full bg-accent px-1 text-[9px] font-bold text-white">{unreadNotifications > 9 ? "9+" : unreadNotifications}</span> : null}</Link>
              <ThemeControl compact />
              <div className="portal-header-avatar hidden h-9 w-9 place-items-center rounded-full text-[11px] font-semibold sm:grid">{initials(name)}</div>
            </div>
          </div>
        </header>
        <main className="portal-main mx-auto w-full max-w-[1500px] px-4 py-6 sm:px-6 sm:py-8 lg:px-9">{children}</main>
      </div>
    </div>
  );
}
