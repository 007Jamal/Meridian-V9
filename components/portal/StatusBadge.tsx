const styles: Record<string, string> = {
  "In Progress": "bg-[#eaf7f0] text-[#1b7a4b]",
  Planning: "bg-[#edf4ff] text-[#2d63bb]",
  "On Hold": "bg-[#f3efff] text-[#6c4ac5]",
  Completed: "bg-[#eef1f5] text-[#536174]",
  "Awaiting Client": "bg-[#fff6df] text-[#9a6a00]",
  "Ready for Client Review": "bg-[#fff6df] text-[#9a6a00]",
  "Changes Requested": "bg-[#fff0ed] text-[#b5472d]",
  "Cancelled": "bg-[#f3f4f6] text-[#667085]",
  "Blocked": "bg-[#fff0ed] text-[#b5472d]",
};

export default function StatusBadge({ status }: { status: string }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[10px] font-semibold ${styles[status] ?? "bg-pale text-navy"}`}>{status}</span>;
}
