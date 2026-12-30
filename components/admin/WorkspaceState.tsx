import Link from "next/link";

export default function WorkspaceState({title,description,error=false,href,label}:{title:string;description:string;error?:boolean;href?:string;label?:string}){
  return <section className="rounded-2xl border border-line bg-white p-6 sm:p-8" role={error?"alert":undefined}><h2 className="font-serif text-2xl">{title}</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-gray">{description}</p>{href&&label&&<Link className="mt-5 inline-flex rounded-lg bg-navy px-4 py-3 text-sm font-semibold text-white" href={href}>{label}</Link>}</section>;
}
