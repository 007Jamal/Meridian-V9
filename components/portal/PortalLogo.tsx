export default function PortalLogo() {
  return (
    <div className="flex items-center gap-2.5 text-white">
      <span className="grid h-9 w-9 place-items-center rounded-[11px] bg-white/10 ring-1 ring-white/10">
        <svg viewBox="0 0 100 100" className="h-6 w-6" aria-hidden="true">
          <path d="M30 68V32l20 24 20-24v36" fill="none" stroke="currentColor" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="font-serif text-[23px] leading-none">Meridian</span>
    </div>
  );
}
