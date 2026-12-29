import MeridianMark from "@/components/brand/MeridianMark";

export default function PortalLogo() {
  return (
    <div className="flex items-center gap-2.5 text-white" aria-label="Meridian Solutions">
      <MeridianMark size={38} className="shrink-0" />
      <span className="flex flex-col leading-none">
        <span className="font-sans text-[21px] font-semibold tracking-[-0.055em]">Meridian</span>
        <span className="mt-[5px] font-sans text-[8px] font-medium uppercase tracking-[0.29em] text-white/60">Solutions</span>
      </span>
    </div>
  );
}
