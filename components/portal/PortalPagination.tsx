import Link from "next/link";
export default function PortalPagination({ page, hasMore, base, label }: { page: number; hasMore: boolean; base: string; label: string }) {
  return <nav aria-label={label} className="flex items-center justify-between gap-3 text-sm text-navy">{page > 1 ? <Link href={`${base}?page=${page - 1}`} className="font-semibold text-accent">Previous</Link> : <span/>}<span>Page {page}</span>{hasMore ? <Link href={`${base}?page=${page + 1}`} className="font-semibold text-accent">Next</Link> : <span/>}</nav>;
}
