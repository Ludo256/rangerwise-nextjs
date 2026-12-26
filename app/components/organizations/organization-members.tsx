import { BackendApiError } from "@/src/lib/backend-api";
import type { AccountProfile } from "@/src/lib/account";
import { membersPath, readAllPages, type Member, type MemberRole } from "@/src/lib/organization-members";
import { MemberRoster } from "./member-roster";

export async function OrganizationMembers({ organization }: { organization: AccountProfile["organizations"][number] }) {
  const { organizationId, membershipId, hierarchyIndex, permissions } = organization;
  const [members, roles] = await Promise.allSettled([
    readAllPages<Member>(membersPath(organizationId)),
    readAllPages<MemberRole>(`/organizations/${encodeURIComponent(organizationId)}/roles`),
  ]);
  const memberError = members.status === "rejected"
    ? members.reason instanceof BackendApiError && members.reason.status === 403 ? "forbidden" : "failed"
    : null;
  return (
    <MemberRoster
      organizationId={organizationId}
      members={members.status === "fulfilled" ? members.value.filter(({ status }) => status === "ACTIVE") : []}
      roles={roles.status === "fulfilled" ? roles.value.map(({ id, name, hierarchyIndex }) => ({ id, name, hierarchyIndex })) : []}
      memberError={memberError}
      rolesUnavailable={roles.status === "rejected"}
      currentMembershipId={membershipId}
      hierarchyIndex={hierarchyIndex}
      canInvite={permissions?.admin?.["members.create"] === true}
      canRemove={permissions?.admin?.["members.delete"] === true}
    />
  );
}
