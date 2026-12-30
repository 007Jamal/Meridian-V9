import {notFound} from "next/navigation";
import {isUuid} from "@/lib/client-commercial-policy";
import EmploymentDetail from "@/components/admin/EmploymentDetail";
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;if(!isUuid(id))notFound();return <EmploymentDetail id={id} kind="contractors"/>;}
