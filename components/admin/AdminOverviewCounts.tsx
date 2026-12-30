"use client";

import { useEffect, useState } from "react";
import { parseAdminOverviewCounts, type AdminOverviewCount } from "@/lib/admin-overview-policy";

type State = { status: "loading" } | { status: "ready"; counts: AdminOverviewCount[] } | { status: "unavailable" };

function CountCards({ counts }: { counts: AdminOverviewCount[] }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{counts.map(item => <div key={item.label} className="rounded-2xl border border-line bg-white p-5"><p className="text-xs text-gray">{item.label}</p><p className="mt-2 text-3xl font-semibold">{item.count ?? <span className="text-base text-gray">Unavailable</span>}</p></div>)}</div>;
}

function LoadingCards() {
  return <div role="status" aria-label="Loading overview counts" aria-busy="true" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
    {[
      "Projects", "People", "Open enquiries", "Invoices", "Support cases", "Permission requests",
    ].map(label => <div key={label} className="rounded-2xl border border-line bg-white p-5">
      <span className="sr-only">Loading {label}</span>
      <div aria-hidden="true" className="h-3 w-24 animate-pulse rounded bg-pale" />
      <div aria-hidden="true" className="mt-3 h-8 w-14 animate-pulse rounded bg-pale" />
    </div>)}
  </div>;
}

export default function AdminOverviewCounts() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/admin/overview", { cache: "no-store", signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error("Overview unavailable");
        const payload: unknown = await response.json();
        if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Overview unavailable");
        const counts = parseAdminOverviewCounts((payload as { counts?: unknown }).counts);
        if (!counts) throw new Error("Overview unavailable");
        setState({ status: "ready", counts });
      })
      .catch(() => { if (!controller.signal.aborted) setState({ status: "unavailable" }); });
    return () => controller.abort();
  }, []);

  if (state.status === "loading") return <LoadingCards />;
  if (state.status === "ready") return <CountCards counts={state.counts} />;
  return <CountCards counts={[
    { label: "Projects", count: null }, { label: "People", count: null }, { label: "Open enquiries", count: null },
    { label: "Invoices", count: null }, { label: "Support cases", count: null }, { label: "Permission requests", count: null },
  ]} />;
}
