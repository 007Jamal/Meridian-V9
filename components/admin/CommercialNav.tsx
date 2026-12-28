import Link from "next/link";
import {commercialStages,type CommercialStage} from "@/lib/commercial-structure";

export default function CommercialNav({current}:{current?:CommercialStage}){
  return <nav aria-label="Client lifecycle" className="mb-7 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">{commercialStages.map((stage,index)=><Link key={stage.key} href={stage.href} aria-current={current===stage.key?"step":undefined} className={`rounded-xl border px-3 py-3 text-xs font-semibold ${current===stage.key?"border-navy bg-navy text-white":"border-line bg-white text-navy hover:bg-pale"}`}><span className="mr-2 opacity-60">{index+1}</span>{stage.label}</Link>)}</nav>;
}
