import type { AccountProfile } from "@/src/lib/account";
import { backendApi } from "@/src/lib/backend-api";
import { readAllPages } from "@/src/lib/organization-members";
import type { PermissionCatalog, PublishedRole } from "@/src/lib/role-management";
import { RoleManager } from "./role-manager";

export async function OrganizationRoles({ organization }: { organization: AccountProfile["organizations"][number] }) {
  const { organizationId, languages, hierarchyIndex, permissions } = organization;
  const [roles, catalog] = await Promise.allSettled([
    readAllPages<PublishedRole>(`/organizations/${encodeURIComponent(organizationId)}/roles`),
    backendApi<PermissionCatalog>("/permissions"),
  ]);
  return <RoleManager
    organizationId={organizationId}
    languages={languages}
    hierarchyIndex={hierarchyIndex}
    grants={permissions?.roles}
    roles={roles.status === "fulfilled" ? roles.value.map(({ id, revisionId, name, description, hierarchyIndex, permissions }) =>
      ({ id, revisionId, name, description, hierarchyIndex, permissions })) : null}
    catalog={catalog.status === "fulfilled" ? catalog.value : null}
  />;
}
