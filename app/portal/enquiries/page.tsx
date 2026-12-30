import ClientRequestList from "@/components/portal/ClientRequestList";
import {loadClientEnquiries} from "@/lib/portal-workspace-data";
import {portalPage} from "@/lib/portal-workspace-policy";
export default async function EnquiriesPage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  const page=portalPage((await searchParams).page),result=await loadClientEnquiries(page);
  return <ClientRequestList title="Enquiries" description="Keep each request separate from your account and follow the updates shared with you." base="/portal/enquiries" page={page} hasMore={result.ok&&result.hasMore} error={!result.ok} items={result.ok?result.rows.map(row=>({id:row.id,title:row.service||"Your enquiry",summary:row.update||row.message,status:row.status,createdAt:row.createdAt})):[]}/>;
}
