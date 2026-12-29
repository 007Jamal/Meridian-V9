import Link from "next/link";
import MeridianMark from "@/components/brand/MeridianMark";

export default function Logo({ variant = "header" }: { variant?: "header" | "footer" }) {
  const footer = variant === "footer";

  return (
    <Link
      href="/"
      aria-label="Meridian Solutions home"
      className={`group inline-flex items-center gap-2.5 ${footer ? "text-white" : "text-navy"}`}
    >
      <MeridianMark size={footer ? 41 : 39} className="shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="font-sans text-[23px] font-semibold tracking-[-0.055em]">Meridian</span>
        <span className={`mt-[5px] font-sans text-[9px] font-medium uppercase tracking-[0.31em] ${footer ? "text-white/65" : "text-navy/60"}`}>
          Solutions
        </span>
      </span>
    </Link>
  );
}
