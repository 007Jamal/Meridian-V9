import InternalCommunicationList from "@/components/admin/InternalCommunicationList";
import {operationsPage} from "@/lib/admin-operations-policy";
export default async function Page({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){return <InternalCommunicationList kind="channels" page={operationsPage((await searchParams).page)}/>;}
