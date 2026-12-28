import Link from "next/link";
export default function OperationsNav(){return <nav aria-label="Internal workspaces" className="mb-6 flex flex-wrap gap-4 text-sm font-semibold text-accent"><Link href="/admin/people">People</Link><Link href="/admin/hr">HR records</Link><Link href="/admin/resources">Resources</Link><Link href="/admin/communications">Communication</Link></nav>;}
