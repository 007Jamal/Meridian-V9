import Link from "next/link";
export default function PortalWorkspaceState({title,description,error=false,href,label}:{title:string;description:string;error?:boolean;href?:string;label?:string}){
  return <section role={error?"alert":undefined} className="rounded-2xl border border-line bg-white p-6 sm:p-8"><h2 className="font-serif text-2xl text-navy">{title}</h2><p className="mt-3 max-w-2xl text-sm leading-7 text-gray">{description}</p>{href&&label&&<Link href={href} className="mt-5 inline-flex rounded-xl bg-navy px-4 py-3 text-sm font-semibold text-white">{label}</Link>}</section>;
}
