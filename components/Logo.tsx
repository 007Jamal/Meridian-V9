import BrandLogo from "@/components/brand/BrandLogo";

export default function Logo({ variant = "header" }: { variant?: "header" | "footer" }) {
  return <BrandLogo surface={variant === "footer" ? "dark" : "auto"} size="standard" />;
}
