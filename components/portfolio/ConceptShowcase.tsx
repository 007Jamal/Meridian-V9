import Link from "next/link";

type ConceptKind = "commerce" | "community" | "screen";

const concepts: { kind: ConceptKind; name: string; category: string; copy: string; theme: string; number: string }[] = [
  { kind: "commerce", name: "Forma House", category: "Commerce · concept", copy: "An editorial storefront built to make considered shopping feel effortless.", theme: "forma", number: "01" },
  { kind: "community", name: "Common Ground", category: "Community · concept", copy: "A welcoming home for a church community, its people, and its weekly rhythm.", theme: "common", number: "02" },
  { kind: "screen", name: "Frame by Frame", category: "Entertainment · concept", copy: "A film discovery experience with room for stories to take centre stage.", theme: "frame", number: "03" },
];

function BrowserBar() {
  return <div aria-hidden="true" className="flex h-7 shrink-0 items-center gap-1.5 border-b border-black/[.07] bg-white/90 px-3 sm:h-8 sm:px-4"><i className="h-1.5 w-1.5 rounded-full bg-[#fa6d61]" /><i className="h-1.5 w-1.5 rounded-full bg-[#f6bf4f]" /><i className="h-1.5 w-1.5 rounded-full bg-[#54c58a]" /><span className="mx-auto mr-[25%] h-3 w-[46%] rounded-full bg-[#f0f1f3]" /></div>;
}

function CommerceScreen() {
  return (
    <div className="concept-screen concept-commerce h-full overflow-hidden">
      <BrowserBar />
      <div className="flex h-[calc(100%-28px)] flex-col px-3 pb-3 pt-2.5 sm:px-5 sm:pb-5 sm:pt-3">
        <div className="flex items-center justify-between border-b border-[#24251f]/10 pb-2 sm:pb-3">
          <span className="font-serif text-[10px] font-semibold tracking-[-.03em] text-[#22251e] sm:text-[16px]">forma<span className="text-[#9d8d6b]">.</span></span>
          <div className="hidden items-center gap-4 text-[6px] font-medium text-[#68685e] sm:flex sm:text-[8px]"><span>Furniture</span><span>Lighting</span><span>Objects</span><span>Journal</span></div>
          <div className="flex items-center gap-1.5 text-[6px] text-[#4e4f48] sm:text-[8px]"><span>Search</span><span className="grid h-3.5 w-3.5 place-items-center rounded-full border border-black/15 sm:h-5 sm:w-5">2</span></div>
        </div>
        <div className="grid min-h-0 flex-1 grid-cols-[1.03fr_.97fr] gap-2 sm:gap-4">
          <div className="flex flex-col justify-center py-2 sm:py-4">
            <span className="text-[5px] font-semibold uppercase tracking-[.17em] text-[#8b7b5d] sm:text-[7px]">Made for living well</span>
            <p className="mt-1.5 max-w-[200px] font-serif text-[15px] leading-[.97] tracking-[-.055em] text-[#282a22] sm:mt-2 sm:max-w-[270px] sm:text-[clamp(1.2rem,1.8vw,2rem)]">Objects for a slower, better day.</p>
            <p className="mt-1.5 max-w-[180px] text-[5px] leading-[1.45] text-[#737368] sm:mt-2.5 sm:text-[8px]">Thoughtful pieces, chosen to make the everyday feel a little more considered.</p>
            <span className="mt-2.5 inline-flex w-fit items-center gap-2 rounded-full bg-[#34382d] px-2.5 py-1.5 text-[5px] font-semibold text-white sm:mt-4 sm:px-3.5 sm:py-2 sm:text-[7px]">Shop the collection <span>→</span></span>
            <div className="mt-3 flex items-center gap-1.5 text-[5px] font-medium text-[#727267] sm:mt-5 sm:gap-2 sm:text-[7px]"><span className="h-1 w-1 rounded-full bg-[#a8895e]" /> Small batch <span className="opacity-40">·</span> Made to last</div>
          </div>
          <div className="relative my-2 overflow-hidden rounded-[8px] bg-[#d5c9b5] sm:my-4 sm:rounded-[14px]">
            <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_68%_40%,#e9dfca_0%,#c5b49a_58%,#9f927d_100%)]" />
            <div className="absolute bottom-[10%] left-[9%] h-[29%] w-[35%] rounded-t-[45%] bg-[#b2a082] shadow-[inset_-9px_0_12px_rgba(63,52,37,.12)]" />
            <div className="absolute bottom-[35%] left-[35%] h-[48%] w-[34%] rounded-[43%_43%_12%_12%] bg-[#eee8dc] shadow-[8px_15px_20px_rgba(67,57,43,.14)]" />
            <div className="absolute bottom-[18%] left-[47%] h-[24%] w-[3px] bg-[#635846]" />
            <div className="absolute bottom-[16%] left-[40%] h-[3px] w-[19%] rounded-full bg-[#635846]" />
            <div className="absolute right-[7%] top-[8%] rounded-full bg-[#f8f5ee]/70 px-1.5 py-1 text-[5px] font-semibold uppercase tracking-widest text-[#5f5c50] sm:text-[6px]">New season</div>
            <span className="absolute bottom-[8%] left-[8%] text-[6px] font-medium text-[#fbf8f0] sm:text-[8px]">Everyday, made better</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function CommunityScreen() {
  return (
    <div className="concept-screen concept-community h-full overflow-hidden">
      <BrowserBar />
      <div className="h-[calc(100%-28px)] px-3 pb-3 pt-2.5 sm:px-5 sm:pb-5 sm:pt-3">
        <div className="flex items-center justify-between border-b border-[#24302a]/10 pb-2 sm:pb-3">
          <span className="text-[8px] font-bold tracking-[-.04em] text-[#24372f] sm:text-[13px]">COMMON<span className="ml-1 font-normal tracking-normal text-[#688271]">GROUND</span></span>
          <div className="hidden items-center gap-4 text-[6px] font-medium text-[#52645a] sm:flex sm:text-[8px]"><span>Our community</span><span>Gatherings</span><span>Stories</span><span>Give</span></div>
          <span className="rounded-full bg-[#29443a] px-2 py-1 text-[5px] font-semibold text-white sm:px-3 sm:text-[7px]">Plan a visit</span>
        </div>
        <div className="relative mt-2.5 flex h-[54%] min-h-[94px] items-end overflow-hidden rounded-[8px] bg-[#667b64] px-3 pb-3 sm:mt-4 sm:rounded-[14px] sm:px-5 sm:pb-5">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_75%_10%,rgba(238,226,189,.8),transparent_34%),linear-gradient(125deg,#bdc7a4_0%,#69806c_45%,#334e45_100%)]" />
          <div className="absolute -right-[2%] -top-[23%] h-[125%] w-[45%] rotate-[-12deg] rounded-[50%_50%_0_0] bg-[#263f35]/30" />
          <div className="absolute bottom-0 left-[44%] h-[68%] w-[17%] rounded-t-[50%] bg-[#e1d9c4]/30" />
          <div className="absolute bottom-0 left-[58%] h-[82%] w-[14%] rounded-t-[50%] bg-[#eef0d8]/20" />
          <div className="relative max-w-[75%] text-white">
            <span className="text-[5px] font-semibold uppercase tracking-[.19em] text-white/70 sm:text-[7px]">A community for the whole of life</span>
            <p className="mt-1 font-serif text-[16px] leading-[.98] tracking-[-.045em] sm:mt-2 sm:text-[clamp(1.2rem,1.8vw,2rem)]">Come as you are.<br />Grow together.</p>
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#f1eee3] px-2.5 py-1 text-[5px] font-semibold text-[#2e453a] sm:mt-3 sm:px-3.5 sm:py-2 sm:text-[7px]">Find your place <span>→</span></span>
          </div>
          <span className="absolute bottom-2 right-2 text-[5px] font-medium text-white/70 sm:bottom-3 sm:right-4 sm:text-[7px]">Sunday · 10:30 am</span>
        </div>
        <div className="mt-2.5 grid grid-cols-[1fr_auto] items-center gap-2 sm:mt-4">
          <div><p className="text-[5px] font-semibold uppercase tracking-[.16em] text-[#788779] sm:text-[7px]">This week at Common Ground</p><p className="mt-1 text-[8px] font-semibold text-[#25372e] sm:text-[12px]">Make room for what matters.</p></div>
          <div className="grid grid-cols-3 gap-1.5 sm:gap-2"><span className="h-7 w-7 rounded-[5px] bg-[#e5e8d9] sm:h-11 sm:w-11 sm:rounded-[8px]" /><span className="h-7 w-7 rounded-[5px] bg-[#d5dfd3] sm:h-11 sm:w-11 sm:rounded-[8px]" /><span className="h-7 w-7 rounded-[5px] bg-[#e7ddcb] sm:h-11 sm:w-11 sm:rounded-[8px]" /></div>
        </div>
      </div>
    </div>
  );
}

function FilmScreen() {
  return (
    <div className="concept-screen concept-film h-full overflow-hidden">
      <BrowserBar />
      <div className="h-[calc(100%-28px)] px-3 pb-3 pt-2.5 sm:px-5 sm:pb-5 sm:pt-3">
        <div className="flex items-center justify-between">
          <span className="text-[8px] font-bold tracking-[.16em] text-white sm:text-[13px]">FRAME<span className="font-light text-[#b8a6ff]">/</span>BY<span className="font-light text-[#b8a6ff]">/</span>FRAME</span>
          <div className="hidden items-center gap-4 text-[6px] text-white/65 sm:flex sm:text-[8px]"><span>Discover</span><span>My list</span><span>About</span></div>
          <span className="grid h-4 w-4 place-items-center rounded-full border border-white/20 text-[6px] text-white sm:h-6 sm:w-6 sm:text-[8px]">J</span>
        </div>
        <div className="relative mt-2.5 flex h-[53%] min-h-[90px] flex-col justify-end overflow-hidden rounded-[8px] bg-[#332c54] px-3 pb-3 sm:mt-4 sm:rounded-[14px] sm:px-5 sm:pb-5">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_30%,#b49bea_0%,#665489_22%,#29263e_62%,#181920_100%)]" />
          <div className="absolute right-[6%] top-[7%] h-[75%] w-[35%] rounded-[50%_50%_8%_8%] border border-white/20 bg-[linear-gradient(160deg,rgba(221,202,255,.7),rgba(66,55,89,.35)_55%,rgba(22,24,30,.1))] shadow-[0_12px_24px_rgba(0,0,0,.35)]" />
          <div className="absolute right-[13%] top-[21%] h-[62%] w-[18%] rounded-[50%_50%_0_0] bg-[#312b43]/75" />
          <div className="relative z-10 max-w-[75%] text-white">
            <span className="text-[5px] font-semibold uppercase tracking-[.18em] text-[#d3c4ff] sm:text-[7px]">Tonight’s feature · 1h 48m</span>
            <p className="mt-1 font-serif text-[16px] leading-[.98] tracking-[-.04em] sm:mt-2 sm:text-[clamp(1.2rem,1.8vw,1.9rem)]">Stories worth<br />staying in for.</p>
            <div className="mt-2 flex items-center gap-1.5 sm:mt-3 sm:gap-2"><span className="rounded-full bg-[#c8b4ff] px-2.5 py-1 text-[5px] font-bold text-[#221d31] sm:px-3.5 sm:py-2 sm:text-[7px]">Explore films</span><span className="text-[5px] text-white/65 sm:text-[7px]">A better kind of watchlist</span></div>
          </div>
          <div className="absolute bottom-0 left-0 h-1/2 w-full bg-gradient-to-t from-black/40 to-transparent" />
        </div>
        <div className="mt-2.5 flex items-center justify-between sm:mt-4"><div><p className="text-[6px] font-semibold text-white sm:text-[9px]">Curated for the curious</p><p className="mt-0.5 text-[5px] text-white/45 sm:text-[7px]">Independent stories, selected with care</p></div><span className="text-[5px] text-[#c8b4ff] sm:text-[7px]">VIEW ALL →</span></div>
        <div className="mt-1.5 grid grid-cols-4 gap-1.5 sm:mt-2.5 sm:gap-2">
          {["#4c4860", "#4a5a59", "#6a544d", "#525c72"].map((color, i) => <div key={color} className="relative h-7 overflow-hidden rounded-[4px] sm:h-11 sm:rounded-[7px]" style={{ background: `linear-gradient(150deg, ${color}, #17181d)` }}><span className="absolute bottom-1 left-1 text-[4px] font-medium text-white/75 sm:bottom-1.5 sm:left-1.5 sm:text-[6px]">{["Blue hour", "Elsewhere", "First light", "Open water"][i]}</span></div>)}
        </div>
      </div>
    </div>
  );
}

const screens = { commerce: CommerceScreen, community: CommunityScreen, screen: FilmScreen };

function ResponsivePreview({ kind, name, featured = false }: { kind: ConceptKind; name: string; featured?: boolean }) {
  const Screen = screens[kind];
  return (
    <div className={`concept-stage concept-stage-${kind} ${featured ? "concept-stage-featured" : ""} relative h-[245px] overflow-hidden rounded-[16px] p-3 sm:h-[300px] sm:rounded-[20px] sm:p-5 lg:h-[326px]`}>
      <div aria-hidden="true" className="concept-halo pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full" />
      <div role="img" aria-label={`${name} desktop website concept preview`} className="concept-desktop absolute left-[5%] top-[9%] z-10 h-[78%] w-[82%] overflow-hidden rounded-[8px] border-[3px] border-[#1c2632] shadow-[0_22px_42px_rgba(12,19,28,.24)] sm:rounded-[11px] sm:border-[5px]">
        <Screen />
      </div>
      <div role="img" aria-label={`${name} mobile screen concept preview`} className={`concept-phone concept-phone-${kind} absolute bottom-[2%] right-[5%] z-20 h-[58%] w-[21%] min-w-[64px] max-w-[102px] overflow-hidden rounded-[13px] border-[3px] border-[#111820] shadow-[0_18px_34px_rgba(12,19,28,.35)] sm:right-[6%] sm:rounded-[18px] sm:border-[5px]`}>
        <div className="h-full overflow-hidden rounded-[9px] sm:rounded-[13px]"><Screen /></div>
      </div>
      <span className="concept-screen-note absolute bottom-3 left-4 z-30 text-[8px] font-semibold uppercase tracking-[.15em] sm:bottom-4 sm:left-6 sm:text-[9px]">Desktop / mobile</span>
    </div>
  );
}

export default function ConceptShowcase() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:gap-5">
      {concepts.map((concept, index) => (
        <article key={concept.kind} className={`concept-card min-w-0 overflow-hidden rounded-[20px] border sm:rounded-[24px] ${index === 0 ? "md:col-span-2" : ""}`}>
          <ResponsivePreview kind={concept.kind} name={concept.name} featured={index === 0} />
          <div className="flex flex-col gap-3 px-4 pb-4 pt-4 sm:flex-row sm:items-end sm:justify-between sm:px-5 sm:pb-5 sm:pt-5">
            <div className="min-w-0">
              <div className="mb-2 flex items-center gap-2"><span className="text-[9px] font-semibold uppercase tracking-[.17em] text-accent">{concept.category}</span><span className="h-px w-4 bg-line" /><span className="text-[9px] text-gray">{concept.number}</span></div>
              <h3 className="concept-title font-serif text-2xl leading-none tracking-[-.035em] sm:text-[1.75rem]">{concept.name}</h3>
              <p className="concept-copy mt-2 max-w-lg text-xs leading-5 sm:text-[13px]">{concept.copy}</p>
            </div>
            <Link href="/portfolio" aria-label={`Browse more concepts like ${concept.name}`} className="concept-link inline-flex shrink-0 items-center gap-2 text-xs font-semibold">Explore work <span aria-hidden="true">→</span></Link>
          </div>
        </article>
      ))}
    </div>
  );
}
