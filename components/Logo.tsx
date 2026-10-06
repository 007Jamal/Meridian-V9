import Link from "next/link";

export default function Logo({ variant = "header" }: { variant?: "header" | "footer" }) {
  const gradId = variant === "footer" ? "logoGradFooter" : "logoGradHeader";
  const size = variant === "footer" ? 38 : 34;

  return (
    <Link href="/" className="flex items-center gap-3">
      <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
        <rect x="4" y="4" width="92" height="92" rx="24" fill={`url(#${gradId})`} />
        <path
          d="M30 68 L30 32 L50 56 L70 32 L70 68"
          fill="none"
          stroke="white"
          strokeWidth="8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
            <stop stopColor={variant === "footer" ? "#5c8ce8" : "#3d6fd1"} />
            <stop offset="1" stopColor={variant === "footer" ? "#3d6fd1" : "#142b4f"} />
          </linearGradient>
        </defs>
      </svg>
      <span className={`font-serif text-2xl ${variant === "footer" ? "text-white" : "text-navy"}`}>
        Meridian <em className="italic text-accent">Solutions</em>
      </span>
    </Link>
  );
}
