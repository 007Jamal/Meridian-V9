import { operationsAccess } from "@/lib/admin-operations-data";
import AdminShell from "@/components/admin/AdminShell";
import OperationsNav from "@/components/admin/OperationsNav";
import WorkspaceState from "@/components/admin/WorkspaceState";
import ResourcePreparation from "@/components/admin/ResourcePreparation";
export default async function NewResourcePage(){const [view,manage]=await Promise.all([operationsAccess("resources.view"),operationsAccess("resources.manage")]);return <AdminShell title="Resource preparation"><OperationsNav/>{view.allowed&&manage.allowed?<div className="space-y-6"><header><h1 className="font-serif text-4xl">New resource preparation</h1><p className="mt-3 text-sm leading-7 text-gray">Prepare content and intended sharing without changing the resource library.</p></header><ResourcePreparation/></div>:<WorkspaceState title="Permission required" description="Resource preparation requires resource viewing and management permission."/>}</AdminShell>;}
