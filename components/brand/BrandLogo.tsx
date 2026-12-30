import Link from "next/link";
import MeridianMark from "@/components/brand/MeridianMark";

type BrandLogoProps = {
  /** `auto` follows the app theme; `dark` is for a dark surface. */
  surface?: "auto" | "dark";
  size?: "compact" | "standard" | "large";
  href?: string | null;
  className?: string;
  showSolutions?: boolean;
  ariaLabel?: string;
};

const sizeClasses = {
  compact: { mark: "h-8 w-8", name: "text-[19px]", label: "text-[7px]" },
  standard: { mark: "h-8 w-8 sm:h-10 sm:w-10", name: "text-[20px] sm:text-[23px]", label: "text-[8px] sm:text-[9px]" },
  large: { mark: "h-12 w-12 sm:h-14 sm:w-14", name: "text-[27px] sm:text-[31px]", label: "text-[9px] sm:text-[10px]" },
} satisfies Record<NonNullable<BrandLogoProps["size"]>, { mark: string; name: string; label: string }>;

export default function BrandLogo({
  surface = "auto",
  size = "standard",
  href = "/",
  className = "",
  showSolutions = true,
  ariaLabel = "Meridian Solutions home",
}: BrandLogoProps) {
  const scale = sizeClasses[size];
  const content = (
    <span className={`inline-flex min-w-0 items-center gap-2.5 ${surface === "dark" ? "text-white" : "text-navy"} ${className}`}>
      <MeridianMark size={40} className={`shrink-0 ${scale.mark}`} />
      <span className="flex min-w-0 flex-col leading-none">
        <span className={`font-sans font-semibold tracking-[-0.055em] ${scale.name}`}>Meridian</span>
        {showSolutions && (
          <span className={`mt-[5px] font-sans font-medium uppercase tracking-[0.29em] opacity-60 ${scale.label}`}>
            Solutions
          </span>
        )}
      </span>
    </span>
  );

  if (href === null) return content;
  return <Link href={href} aria-label={ariaLabel} className="inline-flex rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent">{content}</Link>;
}
