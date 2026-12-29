/** Static concept artwork: these device screens are illustrative, not a live product. */
export default function PortfolioDevicePreview() {
  return (
    <div aria-hidden="true" className="relative isolate min-h-[340px] overflow-hidden rounded-[24px] bg-[#0b1938] p-5 sm:min-h-[400px] sm:rounded-[30px] sm:p-7 lg:min-h-[440px]">
      <div className="pointer-events-none absolute -right-20 -top-24 h-72 w-72 rounded-full bg-blue-500/20 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-28 left-1/4 h-64 w-64 rounded-full bg-indigo-400/15 blur-3xl" />
      <div className="absolute left-5 top-5 z-30 flex items-center gap-2 text-white/70 sm:left-7 sm:top-7">
        <span className="h-1.5 w-1.5 rounded-full bg-[#78a7ff]" />
        <span className="text-[8px] font-semibold uppercase tracking-[0.16em] sm:text-[10px] sm:tracking-[0.2em]">Desktop · tablet · mobile</span>
      </div>

      <div className="absolute left-[5%] top-[15%] z-10 h-[71%] w-[84%] overflow-hidden rounded-[16px] border-[5px] border-[#dce6f3] bg-[#ffffff] shadow-2xl sm:left-[7%] sm:top-[13%] sm:w-[78%] sm:rounded-[20px] sm:border-[7px]">
        <div className="flex h-5 items-center gap-1.5 border-b border-slate-200 bg-[#f5f7fb] px-2 sm:h-7 sm:px-3">
          <i className="h-1 w-1 rounded-full bg-slate-300 sm:h-1.5 sm:w-1.5" /><i className="h-1 w-1 rounded-full bg-slate-300 sm:h-1.5 sm:w-1.5" /><i className="h-1 w-1 rounded-full bg-slate-300 sm:h-1.5 sm:w-1.5" />
          <div className="ml-2 h-2 w-1/3 rounded bg-slate-200 sm:h-2.5" />
        </div>
        <div className="grid h-[calc(100%-20px)] grid-cols-[1.1fr_.9fr] gap-2 p-2.5 sm:h-[calc(100%-28px)] sm:gap-4 sm:p-5">
          <div className="flex min-w-0 flex-col justify-center">
            <div className="flex items-center gap-1.5 text-[6px] font-bold text-[#112754] sm:text-[9px]"><span className="grid h-3 w-3 place-items-center rounded bg-[#1649f5] text-[7px] text-white sm:h-5 sm:w-5 sm:text-[10px]">C</span> CarePath</div>
            <div className="mt-3 text-[12px] font-semibold leading-tight tracking-[-0.04em] text-[#12244a] sm:mt-5 sm:text-[24px] lg:text-[28px]">Care that fits<br />your day.</div>
            <div className="mt-2 max-w-44 text-[6px] leading-3 text-slate-500 sm:mt-3 sm:text-[9px] sm:leading-4">Find a clinician and book a visit in a few simple steps.</div>
            <div className="mt-3 flex h-5 w-20 items-center justify-center rounded-md bg-[#1649f5] text-[6px] font-semibold text-white sm:mt-5 sm:h-8 sm:w-28 sm:rounded-lg sm:text-[9px]">Find a care team</div>
          </div>
          <div className="flex flex-col justify-center gap-1.5 sm:gap-2.5">
            <div className="rounded-lg border border-slate-200 bg-[#f8faff] p-1.5 sm:rounded-xl sm:p-3"><div className="h-1 w-12 rounded bg-slate-300 sm:h-1.5 sm:w-20" /><div className="mt-1.5 h-1.5 w-full rounded bg-slate-200 sm:mt-2 sm:h-2.5" /><div className="mt-1 h-1 w-4/5 rounded bg-slate-200 sm:mt-1.5 sm:h-1.5" /></div>
            <div className="rounded-lg border border-slate-200 bg-[#ffffff] p-1.5 sm:rounded-xl sm:p-3"><div className="flex items-center gap-1.5 sm:gap-2"><div className="h-4 w-4 rounded-full bg-[#d8e5ff] sm:h-7 sm:w-7" /><div className="flex-1"><div className="h-1 w-4/5 rounded bg-slate-300 sm:h-1.5" /><div className="mt-1 h-1 w-3/5 rounded bg-slate-200 sm:mt-1.5 sm:h-1.5" /></div></div><div className="mt-2 flex gap-1 sm:mt-3 sm:gap-1.5"><div className="h-3 flex-1 rounded bg-[#eaf1ff] sm:h-5" /><div className="h-3 flex-1 rounded bg-[#eaf1ff] sm:h-5" /><div className="h-3 flex-1 rounded bg-[#1649f5] sm:h-5" /></div></div>
          </div>
        </div>
      </div>

      <div className="absolute bottom-[8%] right-[4%] z-20 h-[32%] w-[48%] rounded-[18px] border-[5px] border-[#18233d] bg-[#18233d] p-1 shadow-2xl sm:right-[6%] sm:h-[35%] sm:w-[46%] sm:rounded-[22px] sm:border-[7px] sm:p-1.5">
        <div className="h-full overflow-hidden rounded-[12px] bg-[#ffffff] p-2 sm:rounded-[15px] sm:p-3">
          <div className="mx-auto mb-2 h-1 w-8 rounded-full bg-slate-300 sm:mb-3 sm:h-1.5 sm:w-12" />
          <div className="text-[6px] font-bold text-[#112754] sm:text-[8px]">CarePath</div>
          <div className="mt-2 text-[9px] font-semibold leading-tight text-[#12244a] sm:mt-3 sm:text-[13px]">Choose a time<br />that works.</div>
          <div className="mt-2 grid grid-cols-3 gap-1 sm:mt-3"><div className="h-4 rounded border border-slate-200 bg-white sm:h-6" /><div className="h-4 rounded border border-slate-200 bg-white sm:h-6" /><div className="h-4 rounded border border-[#1649f5] bg-[#edf3ff] sm:h-6" /></div>
          <div className="mt-2 space-y-1 sm:mt-3 sm:space-y-1.5"><div className="h-3 rounded border border-slate-200 sm:h-5" /><div className="h-3 rounded border border-slate-200 sm:h-5" /><div className="h-3 rounded bg-[#1649f5] sm:h-5" /></div>
        </div>
      </div>

      <div className="absolute bottom-[6%] left-[52%] z-30 h-[46%] w-[20%] min-w-[70px] max-w-[102px] rounded-[18px] border-[4px] border-[#111827] bg-[#111827] p-1 shadow-2xl sm:left-[55%] sm:h-[49%] sm:w-[18%] sm:rounded-[24px] sm:border-[6px] sm:p-1.5">
        <div className="h-full overflow-hidden rounded-[12px] bg-[#ffffff] p-1.5 sm:rounded-[17px] sm:p-2.5">
          <div className="mx-auto mb-1.5 h-1 w-5 rounded-full bg-slate-300 sm:mb-2 sm:w-8" />
          <div className="text-[5px] font-bold text-[#112754] sm:text-[7px]">CarePath</div>
          <div className="mt-2 text-[7px] font-semibold leading-tight text-[#12244a] sm:mt-2.5 sm:text-[10px]">Your next<br />visit</div>
          <div className="mt-1.5 h-8 rounded-md bg-[#edf3ff] sm:mt-2 sm:h-12 sm:rounded-lg" />
          <div className="mt-1.5 h-2 rounded bg-[#1649f5] sm:mt-2 sm:h-3" />
          <div className="mt-1 h-1 w-3/4 rounded bg-slate-200 sm:mt-1.5 sm:h-1.5" />
        </div>
      </div>
    </div>
  );
}
