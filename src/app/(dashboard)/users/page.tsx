export const dynamic = 'force-dynamic';
import { PageHeader } from "@/components/page-header";
import { RoleGuard } from "@/components/role-guard";
import { UserAdminTable } from "@/components/users/user-admin-table";

export default function UsersPage() {
  return (
    <RoleGuard allowedRoles={["Admin"]}>
      <div className="flex flex-col gap-6">
        <PageHeader
          title="Users"
          description="Activate new sign-ups and set each person's role"
        />
        <UserAdminTable />
      </div>
    </RoleGuard>
  );
}
