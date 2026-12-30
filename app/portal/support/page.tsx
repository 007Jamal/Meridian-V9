import ClientRequestList from "@/components/portal/ClientRequestList";
import {loadClientSupport} from "@/lib/portal-workspace-data";
import {portalPage} from "@/lib/portal-workspace-policy";
export default async function SupportPage({searchParams}:{searchParams:Promise<{page?:string|string[]}>}){
  const page=portalPage((await searchParams).page),result=await loadClientSupport(page);
  return <ClientRequestList title="Support" description="Contact Meridian about your account, billing or delivery and follow the updates shared with you." base="/portal/support" page={page} hasMore={result.ok&&result.hasMore} error={!result.ok} items={result.ok?result.rows.map(row=>({id:row.id,title:row.title,summary:row.update||row.description,status:row.status,createdAt:row.createdAt})):[]}/>;
}
