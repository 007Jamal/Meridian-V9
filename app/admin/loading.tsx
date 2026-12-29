import NavigationLoading from "@/components/NavigationLoading";
import AdminShell from "@/components/admin/AdminShell";

export default function AdminLoading() {
  return <AdminShell title="Loading workspace"><NavigationLoading area="Admin workspace" variant="admin" /></AdminShell>;
}
